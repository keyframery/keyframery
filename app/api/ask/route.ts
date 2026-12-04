import { randomUUID } from "node:crypto"
import { neon } from "@neon/ai-sdk-provider"
import { createUIMessageStreamResponse, stepCountIs, streamText, type LanguageModelUsage } from "ai"
import type { NextRequest } from "next/server"

import type { AskAvailability, AskError, AskErrorCode, AskMetadata, AskUsage } from "@/templates/backroom/ask-contract"

import { retryGeneration } from "./generation"
import { DAILY_SITE_MICROUSD, DAILY_TASKS, fitsTaskInput, reserveRun, usageCost, utcDay } from "./limits"
import { cacheControl, modelInput, readBody, readChat, readVerification, toolOrder, tools } from "./messages"
import { guardTextStream, MAX_MODEL_STEPS, MAX_OUTPUT_TOKENS, SYSTEM } from "./policy"
import {
  askConfig, continuationSchema, COOKIE, promptCode, readSigned, renewSession, sessionCookie,
  sessionOf, sign, TURN_MS, verified, verifyTurnstile, visitorCode,
} from "./session"

export const runtime = "nodejs"
export const maxDuration = 60

const noStore = { "Cache-Control": "no-store" }
const errors: Record<AskErrorCode, { status: number; message: string }> = {
  limit: { status: 429, message: "Ask has reached its limit for now." },
  verification: { status: 401, message: "Ask needs a fresh verification." },
  unavailable: { status: 503, message: "Live Ask is unavailable right now." },
  invalid: { status: 400, message: "Ask couldn’t read that request." },
}

function errorResponse(code: AskErrorCode, retryAfter?: number, reason?: AskError["reason"]) {
  const { message, status } = errors[code]
  const result: AskError = { code, message, retryAfter, reason }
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

function usageOf(usage: LanguageModelUsage): AskUsage | undefined {
  const { inputTokens, outputTokens, totalTokens } = usage
  if (inputTokens === undefined || outputTokens === undefined || !Number.isSafeInteger(inputTokens) ||
      !Number.isSafeInteger(outputTokens) || inputTokens < 0 || outputTokens < 0 || inputTokens + outputTokens <= 0) return
  const measured = inputTokens + outputTokens
  return {
    inputTokens, outputTokens,
    totalTokens: totalTokens && Number.isSafeInteger(totalTokens) ? Math.max(measured, totalTokens) : measured,
    cachedInputTokens: usage.inputTokenDetails.cacheReadTokens ?? 0,
    cacheWriteTokens: usage.inputTokenDetails.cacheWriteTokens ?? 0,
  }
}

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
  const token = readVerification(body)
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
  const chat = readChat(body)
  if (!chat) return errorResponse("invalid")
  const day = utcDay(now)
  const prompt = promptCode(chat.lastUser.id, chat.userText)
  const previous = chat.followUp ? readSigned(config, "continuation", chat.continuation, continuationSchema) : undefined
  if (chat.followUp && (!previous || previous.visitor !== session.id || previous.prompt !== prompt ||
      previous.step < 1 || previous.step >= MAX_MODEL_STEPS || previous.expires <= now)) return errorResponse("invalid")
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
  if (!fitsTaskInput(spent, input.inputBytes)) return errorResponse("limit", undefined, "task")

  try {
    const reservation = await reserveRun({
      task: prompt,
      step,
      visitor: visitorCode(config, session.id, day),
      now,
      siteBudget: siteBudget(),
    }, session.counts)
    if (!reservation.ok) return reservation.reason === "replay" ? errorResponse("invalid")
      : errorResponse("limit", reservation.retryAfter, reservation.reason === "daily" ? "daily" : undefined)
    const headers = new Headers(noStore)
    if (reservation.counts) headers.set("Set-Cookie", sessionCookie(config, { ...session, counts: reservation.counts }, now))
    const counts = reservation.counts ?? session.counts
    const remainingTries = counts?.day === day ? DAILY_TASKS - counts.tasks : undefined

    const inputBound = input.inputBytes
    const stream = retryGeneration((attempt) => {
      // When a failed attempt does not report usage, charge its upper bound.
      const priorInput = attempt * inputBound
      const priorCost = priorInput * 0.125 + attempt * MAX_OUTPUT_TOKENS * 0.5
      return streamText({
        model: neon("claude-haiku-5-5"),
        system: { role: "system", content: SYSTEM, providerOptions: cacheControl },
        messages: input.modelMessages,
        tools,
        toolOrder,
        toolChoice: step === MAX_MODEL_STEPS ? "none" : "auto",
        stopWhen: stepCountIs(1),
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        maxRetries: 0,
        abortSignal: signal,
        experimental_transform: guardTextStream<typeof tools>,
        onError: () => {}, // Provider errors can include credential-bearing request details.
        onFinish: async ({ totalUsage, finishReason }) => {
          const usage = usageOf(totalUsage)
          // With no completed provider usage, retain the site's reservation.
          if (!usage || finishReason === "error") return
          const charge = usageCost(usage, usage.cachedInputTokens, usage.cacheWriteTokens)
          try {
            await reservation.settle(Math.ceil(charge + priorCost))
          } catch {
            console.warn("Ask: usage settlement failed. The reservation stays charged.")
          }
        },
      }).toUIMessageStream({
        originalMessages: input.originals,
        generateMessageId: randomUUID,
        sendReasoning: false,
        onError: () => errors.unavailable.message,
        messageMetadata({ part }): AskMetadata | undefined {
          if (part.type === "start") return { step, remainingTries, retries: attempt }
          if (part.type !== "finish") return
          const usage = usageOf(part.totalUsage)
          const inputTokens = spent + priorInput + (usage?.inputTokens ?? inputBound)
          return {
            step,
            usage,
            remainingTries,
            continuation: part.finishReason === "tool-calls" && step < MAX_MODEL_STEPS
              ? sign(config, "continuation", { visitor: session.id, prompt, step, expires, inputTokens })
              : undefined,
          }
        },
      })
    }, () => !signal.aborted && fitsTaskInput(spent, 2 * inputBound), errors.unavailable.message)

    return createUIMessageStreamResponse({
      headers,
      stream: new ReadableStream({
        async pull(controller) {
          const next = await stream.next()
          if (next.done) controller.close()
          else controller.enqueue(next.value)
        },
        async cancel() { await stream.return() },
      }),
    })
  } catch {
    return errorResponse("unavailable")
  }
}
