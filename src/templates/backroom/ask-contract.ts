export const ASK_MAX_MESSAGE_LENGTH = 400
export const ASK_REFUSAL = "I can only help with this shop's admin."

export function isAskRefusal(text: string) {
  return text.trim() === ASK_REFUSAL
}

export type AskError = {
  code: "limit" | "unavailable" | "invalid"
  message: string
  reason?: "task"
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
}
