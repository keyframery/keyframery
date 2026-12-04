export const ASK_MAX_MESSAGE_LENGTH = 400
export const ASK_REFUSAL = "I can only help with this shop's admin."

export function isAskRefusal(text: string) {
  return text.trim() === ASK_REFUSAL
}

export type AskAvailability = {
  available: boolean
  verified: boolean
  siteKey: string | null
  remainingTries?: number
}

export type AskErrorCode = "limit" | "verification" | "unavailable" | "invalid"

export type AskError = {
  code: AskErrorCode
  message: string
  retryAfter?: number
  reason?: "task" | "daily"
}

export type AskUsage = {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cachedInputTokens: number
  cacheWriteTokens: number
}

export type AskMetadata = {
  step: number
  retries?: number
  usage?: AskUsage
  continuation?: string
  remainingTries?: number
}
