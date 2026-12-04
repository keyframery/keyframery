import { randomUUID } from "node:crypto"
import { neon } from "@neon/ai-sdk-provider"
import { smoothStream, stepCountIs, streamText, type LanguageModelUsage } from "ai"
import type { NextRequest } from "next/server"

import type { AskAvailability, AskError, AskErrorCode, AskMetadata, AskUsage } from "@/templates/backroom/ask-contract"

import { DAILY_SITE_MICROUSD, reserveRun, usageCharge, utcDay } from "./limits"
import { modelInput, readBody, readChat, readVerification, tools } from "./messages"
import { guardTextStream, MAX_MODEL_STEPS, MAX_OUTPUT_TOKENS, SYSTEM } from "./policy"
import {
  askConfig, continuationSchema, COOKIE, promptCode, readSigned, receiptSchema, renewSession, sessionCookie,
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

function errorResponse(code: AskErrorCode, retryAfter?: number) {
  const { message, status } = errors[code]
  const result: AskError = { code, message, retryAfter }
  const headers = new Headers(noStore)
  if (retryAfter) headers.set("Retry-After", String(retryAfter))
  return Response.json(result, { status, headers })
}

export function GET(request: NextRequest) {
  const now = Date.now()
  const config = askConfig()
  const session = config && sessionOf(config, request.cookies.get(COOKIE)?.value, now)
  const result: AskAvailability = { available: !!config, verified: !!session && verified(session, now), siteKey: config?.siteKey ?? null }
  return Response.json(result, { headers: noStore })
}

function usageOf(usage: LanguageModelUsage): AskUsage | undefined {
  const { inputTokens, outputTokens, totalTokens } = usage
  if (inputTokens === undefined || outputTokens === undefined || !Number.isSafeInteger(inputTokens) ||
      !Number.isSafeInteger(outputTokens) || inputTokens < 0 || outputTokens < 0 || inputTokens + outputTokens <= 0) return
  const measured = inputTokens + outputTokens
  return { inputTokens, outputTokens, totalTokens: totalTokens && Number.isSafeInteger(totalTokens) ? Math.max(measured, totalTokens) : measured }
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

  if (!session || !verified(session, now)) return errorResponse("verification")
  const chat = readChat(body)
  if (!chat) return errorResponse("invalid")
  const day = utcDay(now)
  const prompt = promptCode(chat.lastUser.id, chat.userText)
  const previous = readSigned(config, "continuation", chat.continuation, continuationSchema)
  if (chat.followUp && (!previous || previous.visitor !== session.id || previous.prompt !== prompt ||
      previous.step < 1 || previous.step >= MAX_MODEL_STEPS || previous.expires <= now)) return errorResponse("invalid")

  const expires = previous?.expires ?? now + TURN_MS
  const step = (previous?.step ?? 0) + 1
  const receipt = readSigned(config, "receipt", chat.receipt, receiptSchema)
  const credit = receipt?.visitor === session.id && receipt.day === day ? receipt : undefined
  const id = randomUUID()

  let input
  try {
    input = await modelInput(chat)
  } catch {
    return errorResponse("invalid")
  }
  if (!input) return errorResponse("invalid")

  try {
    const reservation = await reserveRun({
      id,
      visitor: visitorCode(config, session.id, day),
      now,
      startsTask: !chat.followUp,
      // A pessimistic per-request bound in UTF-8 bytes, including prompts and schemas.
      tokens: input.inputBytes + MAX_OUTPUT_TOKENS,
      siteBudget: siteBudget(),
    }, session.counts, credit)
    if (!reservation.ok) return errorResponse("limit", reservation.retryAfter)
    const headers = new Headers(noStore)
    if (reservation.counts) headers.set("Set-Cookie", sessionCookie(config, { ...session, counts: reservation.counts }, now))

    const generation = streamText({
      model: neon("claude-haiku-5-5"),
      system: SYSTEM,
      messages: input.modelMessages,
      tools,
      toolChoice: step === MAX_MODEL_STEPS ? "none" : "auto",
      stopWhen: stepCountIs(MAX_MODEL_STEPS),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      maxRetries: 0,
      abortSignal: signal,
      experimental_transform: [guardTextStream<typeof tools>, smoothStream({ delayInMs: 12 })],
      onError: () => {}, // Provider errors can include credential-bearing request details.
      onFinish: async ({ totalUsage }) => {
        const usage = usageOf(totalUsage)
        // With no completed provider usage, leave both reservations charged.
        if (!usage) return
        const charge = usageCharge(usage, totalUsage.inputTokenDetails.cacheReadTokens, totalUsage.inputTokenDetails.cacheWriteTokens)
        try {
          await reservation.settle(charge)
        } catch {
          console.warn("Ask: usage settlement failed. The reservation stays charged.")
        }
      },
    })

    return generation.toUIMessageStreamResponse({
      headers,
      originalMessages: input.originals,
      generateMessageId: randomUUID,
      sendReasoning: false,
      onError: () => errors.unavailable.message,
      messageMetadata({ part }): AskMetadata | undefined {
        if (part.type !== "finish") return
        const usage = usageOf(part.totalUsage)
        return {
          step,
          usage,
          continuation: part.finishReason === "tool-calls" && step < MAX_MODEL_STEPS
            ? sign(config, "continuation", { visitor: session.id, prompt, step, expires })
            : undefined,
          receipt: usage && reservation.counts
            ? sign(config, "receipt", { visitor: session.id, day, id, tokens: usage.totalTokens })
            : undefined,
        }
      },
    })
  } catch {
    return errorResponse("unavailable")
  }
}
