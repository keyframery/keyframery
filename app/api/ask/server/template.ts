import { randomBytes } from "node:crypto"
import type { LanguageModel } from "ai"

import type { AskError, AskTemplate } from "./contract"
import { defaultTemplate } from "./default-template"
import { parseTask, promptCode, readSignedPayload, signPayload, TURN_MS } from "./continuation"
import { generateAsk } from "./generation"
import { modelInput, readBody, readChat } from "./messages"
import { MAX_OUTPUT_TOKENS } from "./policy"

const headers = { "Cache-Control": "no-store" }
const errors = {
  invalid: [400, "Ask couldn’t read that request."],
  unavailable: [503, "Live Ask is unavailable right now."],
  limit: [429, "Ask reached this task’s limit. Changes so far are kept."],
} as const

function errorResponse(code: AskError["code"]) {
  const [status, message] = errors[code]
  const result: AskError = { code, message, ...(code === "limit" && { reason: "task" }) }
  return Response.json(result, { status, headers })
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  if (request.headers.get("sec-fetch-site") === "cross-site") return false
  if (!origin) return true
  try {
    const host = new URL(origin).host
    return host === new URL(request.url).host || host === request.headers.get("host")
  } catch {
    return false
  }
}

export function createAskHandlers(model: LanguageModel | undefined, template: AskTemplate = defaultTemplate) {
  const signingKey = process.env.ASK_SESSION_SECRET || randomBytes(32)
  const { stepCap, taskTokenCap, taskPurpose } = template

  return {
    GET(request: Request) {
      if (!sameOrigin(request)) return errorResponse("invalid")
      return Response.json({ available: !!model }, { headers })
    },
    async POST(request: Request) {
      if (!model) return errorResponse("unavailable")
      if (!sameOrigin(request)) return errorResponse("invalid")
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45_000)])
      const chat = readChat(await readBody(request, signal), template)
      if (!chat) return errorResponse("invalid")

      const now = Date.now()
      const prompt = promptCode(chat.lastUser.id, chat.userText)
      const previous = chat.followUp ? readSignedPayload(signingKey, taskPurpose, chat.continuation, parseTask) : undefined
      if (chat.followUp && (!previous || previous.prompt !== prompt || previous.expires <= now)) return errorResponse("invalid")

      const step = (previous?.step ?? 0) + 1
      const spent = previous?.tokens ?? 0
      const expires = previous?.expires ?? now + TURN_MS
      if (step > stepCap) return errorResponse("limit")

      let input
      try { input = await modelInput(chat) } catch { return errorResponse("invalid") }
      if (!input) return errorResponse("invalid")
      // Reserve a conservative UTF-8 input bound and the maximum output before each generation.
      const bound = input.inputBytes + MAX_OUTPUT_TOKENS
      if (spent + bound > taskTokenCap) return errorResponse("limit")

      return generateAsk({
        model, input, signal, headers, lastStep: step === stepCap,
        canRetry: () => spent + 2 * bound <= taskTokenCap,
        start: (retries) => ({ step, retries }),
        finish(retries, usage, hasToolCalls) {
          const tokens = spent + retries * bound + (usage?.totalTokens ?? bound)
          const continuation = hasToolCalls && step < stepCap
            ? signPayload(signingKey, taskPurpose, { prompt, step, tokens, expires })
            : undefined
          return { step, usage, continuation }
        },
      })
    },
  }
}
