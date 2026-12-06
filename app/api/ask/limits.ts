import { neon } from "@neondatabase/serverless"

import type { AskUsage } from "./server/contract"

export const DAILY_TASKS = 20
export const TASK_INPUT_TOKENS = 150_000
export const TASKS_PER_MINUTE = 6
export const DAILY_SITE_MICROUSD = 3_000_000
export const RESERVE_MICROUSD = 20_000
const MINUTE = 60_000

export const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10)

type TaskStart = { id: string; at: number }
export type VisitorCounts = { day: string; tasks: number; recent: TaskStart[] }

type Run = {
  task: string
  step: number
  visitor: string
  now: number
  siteBudget: number
}

type LimitReason = "rate" | "daily" | "budget" | "replay"
type Rejection = { ok: false; reason: LimitReason; retryAfter?: number }
type Admission = { ok: true; counts?: VisitorCounts; settle: (cost: number) => void | Promise<void> }
type Decision = Admission | Rejection

function rejection(reason: LimitReason, now: number, firstTask = now): Rejection {
  if (reason === "replay") return { ok: false, reason }
  const retryAt = reason === "rate" ? firstTask + MINUTE : Date.parse(utcDay(now)) + 86_400_000
  return { ok: false, reason, retryAfter: Math.max(1, Math.ceil((retryAt - now) / 1000)) }
}

export function fitsTaskInput(spent: number, inputBound: number, taskTokenCap = TASK_INPUT_TOKENS) {
  return spent + inputBound <= taskTokenCap
}

// Neon Haiku 5.5's published USD per million token rates are also microdollars per token.
export function usageCost(usage: AskUsage, cached = 0, cacheWrites = 0) {
  const input = usage.inputTokens
  const read = Math.min(input, Math.max(0, cached))
  const write = Math.min(input - read, Math.max(0, cacheWrites))
  const tier = input > 100_000 ? 5 : 1
  return Math.ceil(tier * ((input - read - write) * 0.1 + read * 0.01 + write * 0.125 + usage.outputTokens * 0.5))
}

function recentStarts(now: number, ...lists: TaskStart[][]) {
  const points = new Map(lists.flat().map((point) => [point.id, point]))
  return [...points.values()].filter(({ at }) => at > now - MINUTE).sort((a, b) => a.at - b.at)
}

/** Reservations count before any generation begins. The fallback is scoped to this Node instance. */
export function createMemoryLimits() {
  let day = ""
  let siteCost = 0
  let visitors = new Map<string, VisitorCounts>()
  let generations = new Set<string>()

  function reserve(run: Run, saved?: VisitorCounts): Decision {
    const today = utcDay(run.now)
    if (today !== day) {
      day = today
      siteCost = 0
      visitors = new Map()
      generations = new Set()
    }

    const generation = `${run.visitor}:${run.task}:${run.step}`
    if (generations.has(generation)) return rejection("replay", run.now)

    let counts: VisitorCounts | undefined
    if (run.step === 1) {
      const local = visitors.get(run.visitor)
      const tasks = Math.max(local?.tasks ?? 0, saved?.day === today ? saved.tasks : 0)
      const recent = recentStarts(run.now, saved?.recent ?? [], local?.recent ?? [])
      if (tasks >= DAILY_TASKS) return rejection("daily", run.now)
      if (recent.length >= TASKS_PER_MINUTE) return rejection("rate", run.now, recent[0].at)
      counts = { day, tasks: tasks + 1, recent: [...recent, { id: run.task, at: run.now }] }
    }
    if (siteCost + RESERVE_MICROUSD > run.siteBudget) return rejection("budget", run.now)

    if (counts) visitors.set(run.visitor, counts)
    siteCost += RESERVE_MICROUSD
    generations.add(generation)
    let settled = false
    return {
      ok: true,
      counts,
      settle(cost) {
        if (day !== today || settled) return
        settled = true
        siteCost += cost - RESERVE_MICROUSD
      },
    }
  }

  return { reserve }
}

const memory = createMemoryLimits()
let warned = false

export async function reserveRun(run: Run, saved?: VisitorCounts): Promise<Decision> {
  const address = process.env.ASK_DATABASE_URL
  if (address) {
    const sql = neon(address, { fetchOptions: { signal: AbortSignal.timeout(4000) } })
    const day = utcDay(run.now)
    try {
      const [row] = await sql`select * from public.reserve_ask(
        ${day}::date, ${run.visitor}::text, ${new Date(run.now).toISOString()}::timestamptz, ${run.task}::text, ${run.step}::int,
        ${RESERVE_MICROUSD}::bigint, ${DAILY_TASKS}::int, ${TASKS_PER_MINUTE}::int, ${run.siteBudget}::bigint
      )`
      if (row.reason === "rate") return rejection("rate", run.now, Number(row.first_task_ms))
      if (row.reason === "daily" || row.reason === "budget" || row.reason === "replay") return rejection(row.reason, run.now)
      if (row.reason !== "ok") throw new Error("Invalid Ask reservation response")
      const recent = recentStarts(run.now, saved?.recent ?? []).slice(1 - TASKS_PER_MINUTE)
      return {
        ok: true,
        counts: run.step === 1 ? { day, tasks: Number(row.tasks_used), recent: [...recent, { id: run.task, at: run.now }] } : undefined,
        async settle(cost) {
          const settleSql = neon(address, { fetchOptions: { signal: AbortSignal.timeout(4000) } })
          const adjustment = cost - RESERVE_MICROUSD
          await settleSql`update public.ask_usage set cost_microusd = cost_microusd + ${adjustment}
            where day = ${day}::date and visitor = 'site'`
        },
      }
    } catch (error) {
      // Fall back only for unapplied schema. An ambiguous reserve must not spend twice.
      if (!(error && typeof error === "object" && "code" in error && (error.code === "42P01" || error.code === "42883"))) throw error
    }
  }

  if (!warned) {
    warned = true
    console.warn("Ask: shared counters are unavailable. Using per-instance counters and signed visitor counts.")
  }
  return memory.reserve(run, saved)
}
