export type AskPermissionMode = "every" | "risky" | "never"
export type AskRiskyAction = "refund" | "cancel" | "sensitive" | "delete" | "remove" | "role-change" | "plan-change" | "sign-out" | "bulk"
export type AskSuggestion = { id: string; text: string }

export type AskConfig = {
  defaultMode: AskPermissionMode
  rememberMode: boolean
  modes: readonly [AskPermissionMode, ...AskPermissionMode[]]
  riskyActions: readonly AskRiskyAction[]
  suggestions: readonly AskSuggestion[]
  productName: string
  stepCap: number
  taskTokenCap: number
}

/** This file is shared with the browser. Choose the model and keep credentials in the server route. */
export const askConfig: AskConfig = {
  defaultMode: "every",
  rememberMode: false,
  modes: ["every", "risky", "never"],
  riskyActions: ["refund", "cancel", "sensitive", "delete", "remove", "role-change", "plan-change", "sign-out", "bulk"],
  suggestions: [
    { id: "sales-pipeline", text: "Show the sales pipeline value" },
    { id: "billing-plan", text: "What billing plan are we on?" },
    { id: "complete-onboarding", text: "Complete the task Confirm kickoff attendees" },
    { id: "digest-email", text: "Turn off email for the weekly digest" },
  ],
  productName: "Larkspur",
  stepCap: 10,
  taskTokenCap: 150_000,
}

export const askPermissionModes = {
  every: "Every change",
  risky: "Only risky ones",
  never: askConfig.rememberMode ? "Never" : "Never (this session)",
} satisfies Record<AskPermissionMode, string>
