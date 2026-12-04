export type AskPermissionMode = "every" | "risky" | "never"
export type AskRiskyAction = "refund" | "cancel" | "delete" | "remove" | "role-change" | "plan-change" | "sign-out" | "bulk"
export type AskSuggestion = { id: string; text: string }

export type AskConfig = {
  defaultMode: AskPermissionMode
  rememberMode: boolean
  modes: readonly [AskPermissionMode, ...AskPermissionMode[]]
  riskyActions: readonly AskRiskyAction[]
  suggestions: readonly AskSuggestion[]
  shopName: string
  stepCap: number
  taskTokenCap: number
}

/** This file is shared with the browser. Choose the model and keep credentials in the server route. */
export const askConfig: AskConfig = {
  defaultMode: "every",
  rememberMode: false,
  modes: ["every", "risky", "never"],
  riskyActions: ["refund", "cancel", "delete", "remove", "role-change", "plan-change", "sign-out", "bulk"],
  suggestions: [
    { id: "receive-stock", text: "Receive 12 Pebble shore frames" },
    { id: "fulfil-order", text: "Fulfil Matteo Gallagher's order #1460" },
    { id: "out-of-stock", text: "Show out-of-stock variants" },
    { id: "paid-unshipped", text: "Show paid orders that haven't shipped" },
  ],
  shopName: "Tideline Prints",
  stepCap: 10,
  taskTokenCap: 150_000,
}

export const askPermissionModes = {
  every: "Every change",
  risky: "Only risky ones",
  never: askConfig.rememberMode ? "Never" : "Never (this session)",
} satisfies Record<AskPermissionMode, string>
