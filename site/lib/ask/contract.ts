import type { AskError, AskMetadata } from "@/templates/backroom/ask-contract"

export type AskAvailability = {
  available: boolean
  verified: boolean
  siteKey: string | null
  remainingTries?: number
}

export type HostedAskErrorCode = AskError["code"] | "verification"
export type HostedAskError = Omit<AskError, "code" | "reason"> & {
  code: HostedAskErrorCode
  retryAfter?: number
  reason?: "task" | "daily"
}
export type HostedAskMetadata = AskMetadata & { remainingTries?: number }
