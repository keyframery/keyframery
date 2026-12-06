export type AskTemplateId = "backroom" | "frontdesk"

export type AskTemplate = {
  id: AskTemplateId
  productName: string
  systemPrompt: string
  refusal: string
  suggestions: readonly { id: string; text: string }[]
  stepCap: number
  taskTokenCap: number
  messageLength: number
  taskPurpose: `${AskTemplateId}:ask:task`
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
