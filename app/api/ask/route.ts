import { randomUUID } from "node:crypto"
import { neon } from "@neon/ai-sdk-provider"
import { z } from "zod"
import type { NextRequest } from "next/server"

import { promptCode, TURN_MS } from "./server/continuation"
import { generateAsk } from "./server/generation"
import { recordAsk } from "./log"
import { requestFacts } from "@site/lib/usage"
import { modelInput, readBody, readChat, requestedTemplate } from "./server/messages"
import { MAX_OUTPUT_TOKENS } from "./server/policy"
import type { AskAvailability, HostedAskError, HostedAskErrorCode, HostedAskMetadata } from "@site/lib/ask/contract"

import { DAILY_SITE_MICROUSD, DAILY_TASKS, fitsTaskInput, reserveRun, usageCost, utcDay } from "./limits"
import {
  askConfig, continuationSchema, COOKIE, readSigned, renewSession, sessionCookie,
  sessionOf, sign, verified, verifyTurnstile, visitorCode,
} from "./session"
import { selectAskTemplate } from "./templates"

export const runtime = "nodejs"

export const maxDuration = 60

const noStore = { "Cache-Control": "no-store" }
const errors: Record<HostedAskErrorCode, { status: number; message: string }> = {
  limit: { status: 429, message: "Ask has reached its limit for now." },
  verification: { status: 401, message: "Ask needs a fresh verification." },
  unavailable: { status: 503, message: "Live Ask is unavailable right now." },
  invalid: { status: 400, message: "Ask couldn’t read that request." },
}

function errorResponse(code: HostedAskErrorCode, retryAfter?: number, reason?: HostedAskError["reason"]) {
  const { message, status } = errors[code]
  const result: HostedAskError = { code, message, retryAfter, reason }
  const headers = new Headers(noStore)
  if (retryAfter) headers.set("Retry-After", String(retryAfter))
  return Response.json(result, { status, headers })
}

export function GET(request: NextRequest) {
  const now = Date.now()
  const config = askConfig()
  const session = config && sessionOf(config, request.cookies.get(COOKIE)?.value, now)
  const counts = session?.counts
  const result: AskAvailability = {
    available: !!config, verified: !!session && verified(session, now), siteKey: config?.siteKey ?? null,
    remainingTries: counts?.day === utcDay(now) ? DAILY_TASKS - counts.tasks : undefined,
  }
  return Response.json(result, { headers: noStore })
}

const verification = z.object({ token: z.string().min(1).max(2048), template: z.unknown().optional() }).strict()

function siteBudget() {
  const devBudget = process.env.NODE_ENV === "production" ? undefined : Number(process.env.ASK_TEST_SITE_BUDGET_MICROUSD)
  return devBudget && Number.isSafeInteger(devBudget) && devBudget > 0
    ? Math.min(DAILY_SITE_MICROUSD, devBudget)
    : DAILY_SITE_MICROUSD
}

function requestOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (request.headers.get("sec-fetch-site") === "cross-site") return false
  if (!origin) return true
  try {
    return new URL(origin).host === request.nextUrl.host || new URL(origin).host === request.headers.get("host")
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const config = askConfig()
  if (!config) return errorResponse("unavailable")
  if (!requestOrigin(request)) return errorResponse("invalid")
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45_000)])
  const body = await readBody(request, signal)
  const template = selectAskTemplate(requestedTemplate(body))
  if (!template) return errorResponse("invalid")
  const token = verification.safeParse(body).data?.token
  const now = Date.now()
  const session = sessionOf(config, request.cookies.get(COOKIE)?.value, now)

  if (token) {
    if (verified(session, now)) return GET(request)
    try {
      if (!await verifyTurnstile(config, token, request.nextUrl.hostname, signal)) return errorResponse("verification")
      const clock = Date.now()
      const renewed = renewSession(session?.id ?? randomUUID(), clock, session)
      const result: AskAvailability = { available: true, verified: true, siteKey: config.siteKey }
      return Response.json(result, { headers: { ...noStore, "Set-Cookie": sessionCookie(config, renewed, clock) } })
    } catch {
      return errorResponse("unavailable")
    }
  }

  if (!session) return errorResponse("verification")
  const chat = readChat(body, template)
  if (!chat) return errorResponse("invalid")
  const day = utcDay(now)
  const prompt = promptCode(chat.lastUser.id, chat.userText)
  // Keep hosted Backroom continuations issued before the second template was added.
  const purpose = template.id === "backroom" ? "continuation" : template.taskPurpose
  const previous = chat.followUp ? readSigned(config, purpose, chat.continuation, continuationSchema) : undefined
  if (chat.followUp && (!previous || previous.visitor !== session.id || previous.prompt !== prompt ||
      previous.step < 1 || previous.step >= template.stepCap || previous.expires <= now)) return errorResponse("invalid")
  if (!previous && !verified(session, now)) return errorResponse("verification")

  const expires = previous?.expires ?? now + TURN_MS
  const step = (previous?.step ?? 0) + 1
  const spent = previous?.inputTokens ?? 0

  let input
  try {
    input = await modelInput(chat)
  } catch {
    return errorResponse("invalid")
  }
  if (!input) return errorResponse("invalid")
  // Check the UTF-8 bound before a call, then carry forward measured input usage when available.
  if (!fitsTaskInput(spent, input.inputBytes, template.taskTokenCap)) return errorResponse("limit", undefined, "task")

  const visitor = visitorCode(config, session.id, day)
  // Prefix Frontdesk's task key for replay tracking and logs. Legacy Backroom keys have no prefix.
  const task = template.id === "backroom" ? prompt : `${template.id}:${prompt}`
  // What people ask (db/ask.sql ask_log): the request on step 1, then what each step did.
  const log = { task, step, visitor, country: requestFacts(request.headers).country,
    prompt: step === 1 ? chat.userText : undefined }

  try {
    const reservation = await reserveRun({
      task,
      step,
      visitor,
      now,
      siteBudget: siteBudget(),
    }, session.counts)
    if (!reservation.ok) {
      if (reservation.reason === "replay") return errorResponse("invalid")
      await recordAsk({ ...log, outcome: "limit", answer: `Limit: ${reservation.reason}` })
      return errorResponse("limit", reservation.retryAfter, reservation.reason === "daily" ? "daily" : undefined)
    }
    const headers = new Headers(noStore)
    if (reservation.counts) headers.set("Set-Cookie", sessionCookie(config, { ...session, counts: reservation.counts }, now))
    const counts = reservation.counts ?? session.counts
    const remainingTries = counts?.day === day ? DAILY_TASKS - counts.tasks : undefined

    const inputBound = input.inputBytes
    return generateAsk({
      model: neon("claude-haiku-5-5"), input, signal, headers, lastStep: step === template.stepCap,
      canRetry: () => fitsTaskInput(spent, 2 * inputBound, template.taskTokenCap),
      start: (retries): HostedAskMetadata => ({ step, remainingTries, retries }),
      finish(attempt, usage, hasToolCalls): HostedAskMetadata {
        const inputTokens = spent + attempt * inputBound + (usage?.inputTokens ?? inputBound)
        return {
          step,
          usage,
          remainingTries,
          continuation: hasToolCalls && step < template.stepCap
            ? sign(config, purpose, { visitor: session.id, prompt, step, expires, inputTokens })
            : undefined,
        }
      },
      async settle(attempt, usage) {
        // When a failed attempt does not report usage, charge its upper bound.
        const priorCost = attempt * (inputBound * 0.125 + MAX_OUTPUT_TOKENS * 0.5)
        const charge = usageCost(usage, usage.cachedInputTokens, usage.cacheWriteTokens)
        try {
          await reservation.settle(Math.ceil(charge + priorCost))
        } catch {
          console.warn("Ask: usage settlement failed. The reservation stays charged.")
        }
        await recordAsk({ ...log, cost: Math.ceil(charge + priorCost) })
      },
      observe: (record) => recordAsk({
        ...log,
        tools: record.tools,
        answer: record.text.trim() || undefined,
        outcome: record.failed ? "error" : record.tools.length ? "acted" : "answered",
      }),
    })
  } catch {
    return errorResponse("unavailable")
  }
}
