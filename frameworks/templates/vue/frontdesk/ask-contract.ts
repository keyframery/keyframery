export const ASK_MAX_MESSAGE_LENGTH = 400
export const ASK_REFUSAL = "I can only help with Larkspur's admin."

export function isAskRefusal(text: string) {
  return text.trim() === ASK_REFUSAL
}

export type AskError = {
  code: "limit" | "unavailable" | "invalid" | "verification"
  message: string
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
  remainingTries?: number
  step: number
  retries?: number
  usage?: AskUsage
  continuation?: string
}
