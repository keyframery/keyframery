/* The error pages: 401, 403, 404, 500 and 503, inside the shell or on their own. Each has a very
   large number, one line that says what happened, one that says what to do, and ways out that
   work. `PageErrorBoundary` shows the 500 in place of a page that fails to render. */

export const errorCodes = ["401", "403", "404", "500", "503"] as const
export type ErrorCode = (typeof errorCodes)[number]

export const errorCopy: Record<ErrorCode, { title: string; body: string }> = {
  "401": { title: "You're signed out", body: "Sign in again to get back to Tideline Prints. Anything you were doing is still where you left it." },
  "403": { title: "This page isn't open to your role", body: "Your account can't see this page. Ask Niamh Brennan, the store owner, to change your role in Team and roles." },
  "404": { title: "We couldn't find that page", body: "The address may be mistyped, or the page has moved. Check it, or start again from the dashboard." },
  "500": { title: "Something broke on our side", body: "The page hit an error while it was loading. We've logged it. Try again, and if it keeps happening, write to support." },
  "503": { title: "Backroom is down for a short update", body: "We're updating the admin and will be back by 15:30 Dublin time. Your shop stays open and orders keep coming in." },
}
