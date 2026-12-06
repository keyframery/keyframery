/* The error pages: 401, 403, 404, 500 and 503, inside the shell or on their own. Each has a very
   large number, one line that says what happened, one that says what to do, and ways out that
   work. `PageErrorBoundary` shows the 500 in place of a page that fails to render. */

import type { AuthMessage } from "./auth-strings"

export { default as ErrorPage } from "./errors/ErrorPage.vue"
export { default as PageErrorBoundary } from "./errors/PageErrorBoundary.vue"

export const errorCodes = ["401", "403", "404", "500", "503"] as const
export type ErrorCode = (typeof errorCodes)[number]

export const errorCopy: Record<ErrorCode, { title: AuthMessage; body: AuthMessage }> = {
  "401": { title: "You're signed out", body: "Sign in again to return to Larkspur. Anything you were doing is still where you left it." },
  "403": { title: "This page isn't open to your role", body: "Ask your workspace administrator for access to this page." },
  "404": { title: "We couldn't find that page", body: "The address may be mistyped, or the page has moved. Check it, or start again from the dashboard." },
  "500": { title: "Something broke on our side", body: "The page hit an error while it was loading. Try again, or contact your workspace administrator if the issue continues." },
  "503": { title: "Larkspur is down for a short update", body: "We're updating the workspace. Appointment booking remains available during this update." },
}
