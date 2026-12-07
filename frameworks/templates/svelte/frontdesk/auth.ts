/* Sign in, the two-step and email codes, sign up, forgot and reset, the lock screen and signed out. */
import { resolve, type Router } from "./router.svelte"

export { default as AuthFrame } from "./auth-frame.svelte"
export { default as SignInPage } from "./sign-in-page.svelte"
export { default as CodePage } from "./code-page.svelte"
export { default as SignUpPage } from "./sign-up-page.svelte"
export { default as ForgotPasswordPage } from "./forgot-password-page.svelte"
export { default as ResetPasswordPage } from "./reset-password-page.svelte"
export { default as LockScreenPage } from "./lock-screen-page.svelte"
export { default as SignedOutPage } from "./signed-out-page.svelte"

/** Preserve the explicit layout across links and form redirects. */
export function authAddress(router: Router, to: string) {
  const variant = router.query.get("variant")
  if (variant !== "split" && variant !== "centered") return to
  const [path, search = ""] = to.split("?")
  const params = new URLSearchParams(search)
  params.set("variant", variant)
  return `${path}?${params}`
}

export function authDestination(router: Router) {
  const next = router.query.get("next")
  if (!next?.startsWith("/") || next.startsWith("//") || /[\\\t\r\n]/.test(next)) return "/"
  const match = resolve(router.routes, next.split("?")[0])
  return match && match.route.layout !== "bare" ? next : "/"
}
