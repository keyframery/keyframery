import { neon } from "@neondatabase/serverless"

import type { AskUsage } from "@/templates/backroom/ask-contract"

export const DAILY_TOKENS = 150_000
export const TASKS_PER_MINUTE = 6
export const DAILY_SITE_MICROUSD = 3_000_000
export const RESERVE_MICROUSD = 20_000
const MINUTE = 60_000

export const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10)

type RequestPoint = { id: string; at: number }
export type VisitorCounts = { day: string; tokens: number; recent: RequestPoint[] }
export type PendingReservation = { id: string; tokens: number }
export type SavedCounts = VisitorCounts & { pending?: PendingReservation }

type Run = {
  id: string
  visitor: string
  now: number
  tokens: number
  startsTask: boolean
  siteBudget: number
}

type Charge = { tokens: number; cost: number }
type Rejection = { ok: false; reason: "rate" | "tokens" | "budget"; retryAfter: number }
type Admission = { ok: true; counts?: SavedCounts; settle: (actual: Charge) => void | Promise<void> }
type Decision = Admission | Rejection

export function rejection(reason: Rejection["reason"], now: number, firstRequest = now): Rejection {
  const retryAt = reason === "rate" ? firstRequest + MINUTE : Date.parse(utcDay(now)) + 86_400_000
  return { ok: false, reason, retryAfter: Math.max(1, Math.ceil((retryAt - now) / 1000)) }
}

// Neon Haiku 5.5's published USD per million token rates are also microdollars per token.
export function usageCharge(usage: AskUsage, cached = 0, cacheWrites = 0): Charge {
  const input = usage.inputTokens
  const read = Math.min(input, Math.max(0, cached))
  const write = Math.min(input - read, Math.max(0, cacheWrites))
  const tier = input > 100_000 ? 5 : 1
  return {
    tokens: Math.max(usage.totalTokens, input + usage.outputTokens),
    cost: Math.ceil(tier * ((input - read - write) * 0.1 + read * 0.01 + write * 0.125 + usage.outputTokens * 0.5)),
  }
}

/** Reservations count before any generation begins. The fallback is scoped to this Node instance. */
export function createMemoryLimits() {
  let day = ""
  let siteCost = 0
  let visitors = new Map<string, VisitorCounts>()
  // Retain signed-cookie reconciliation after a browser reload on this instance.
  let settled = new Map<string, number>()

  function reserve(run: Run, saved?: SavedCounts, receipt?: { id: string; tokens: number }): Decision {
    const today = utcDay(run.now)
    if (today !== day) {
      day = today
      siteCost = 0
      visitors = new Map()
      settled = new Map()
    }

    const local = visitors.get(run.visitor)
    const prior = saved?.day === today ? saved : undefined
    let savedTokens = prior?.tokens ?? 0
    if (prior?.pending) {
      const actual = settled.get(prior.pending.id) ?? (receipt?.id === prior.pending.id ? receipt.tokens : undefined)
      if (actual !== undefined) savedTokens += actual - prior.pending.tokens
    }

    const tokens = Math.max(local?.tokens ?? 0, savedTokens)
    const byId = new Map([...prior?.recent ?? [], ...local?.recent ?? []].map((point) => [point.id, point]))
    const recent = [...byId.values()].filter(({ at }) => at > run.now - MINUTE).sort((a, b) => a.at - b.at)
    if (run.startsTask && recent.length >= TASKS_PER_MINUTE) return rejection("rate", run.now, recent[0].at)
    if (tokens + run.tokens > DAILY_TOKENS) return rejection("tokens", run.now)
    if (siteCost + RESERVE_MICROUSD > run.siteBudget) return rejection("budget", run.now)

    if (run.startsTask) recent.push({ id: run.id, at: run.now })
    const counts = { day, tokens: tokens + run.tokens, recent }
    visitors.set(run.visitor, counts)
    siteCost += RESERVE_MICROUSD

    return {
      ok: true,
      counts: { ...counts, pending: { id: run.id, tokens: run.tokens } },
      settle(actual) {
        if (day !== today || settled.has(run.id)) return
        settled.set(run.id, actual.tokens)
        const latest = visitors.get(run.visitor)!
        visitors.set(run.visitor, { ...latest, tokens: latest.tokens + actual.tokens - run.tokens })
        siteCost += actual.cost - RESERVE_MICROUSD
      },
    }
  }

  return { reserve }
}

const memory = createMemoryLimits()
let warned = false

export async function reserveRun(run: Run, saved?: SavedCounts, receipt?: { id: string; tokens: number }): Promise<Decision> {
  const address = process.env.ASK_DATABASE_URL
  if (address) {
    const sql = neon(address, { fetchOptions: { signal: AbortSignal.timeout(4000) } })
    const day = utcDay(run.now)
    try {
      const [row] = await sql`select * from public.reserve_ask(
        ${day}::date, ${run.visitor}::text, ${new Date(run.now).toISOString()}::timestamptz, ${run.tokens}::int,
        ${RESERVE_MICROUSD}::bigint, ${DAILY_TOKENS}::int, ${TASKS_PER_MINUTE}::int, ${run.siteBudget}::bigint, ${run.startsTask}::boolean
      )`
      if (row.reason === "rate") return rejection("rate", run.now, Number(row.first_request_ms))
      if (row.reason === "tokens" || row.reason === "budget") return rejection(row.reason, run.now)
      if (row.reason !== "ok") throw new Error("Invalid Ask reservation response")
      return {
        ok: true,
        async settle(actual) {
          // A timeout belongs to the settlement call, not the earlier reservation.
          const settleSql = neon(address, { fetchOptions: { signal: AbortSignal.timeout(4000) } })
          const tokens = actual.tokens - run.tokens
          const cost = actual.cost - RESERVE_MICROUSD
          await settleSql.transaction((tx) => ["site", run.visitor].map((key) => tx`update public.ask_usage
            set tokens = tokens + ${tokens}, cost_microusd = cost_microusd + ${cost}
            where day = ${day}::date and visitor = ${key}`))
        },
      }
    } catch (error) {
      // Fall back only for unapplied schema. An ambiguous/failed reservation must not spend twice.
      if (!(error && typeof error === "object" && "code" in error && (error.code === "42P01" || error.code === "42883"))) throw error
    }
  }

  if (!warned) {
    warned = true
    console.warn("Ask: shared counters are unavailable. Using per-instance counters and signed visitor counts.")
  }
  return memory.reserve(run, saved, receipt)
}
