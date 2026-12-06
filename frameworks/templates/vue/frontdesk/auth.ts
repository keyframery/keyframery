/* Sign in, the two-step and email codes, sign up, forgot and reset password, the lock screen and
   the signed-out page. Each page is its own SFC under auth/. */
import { h, type FunctionalComponent } from "vue"

import { resolve, type Router } from "./router"
import CodePage from "./auth/CodePage.vue"

export { default as AuthFrame } from "./auth/AuthFrame.vue"
export { default as ForgotPasswordPage } from "./auth/ForgotPasswordPage.vue"
export { default as LockScreenPage } from "./auth/LockScreenPage.vue"
export { default as ResetPasswordPage } from "./auth/ResetPasswordPage.vue"
export { default as SignedOutPage } from "./auth/SignedOutPage.vue"
export { default as SignInPage } from "./auth/SignInPage.vue"
export { default as SignUpPage } from "./auth/SignUpPage.vue"

export const TwoStepPage: FunctionalComponent = () => h(CodePage, { kind: "two-step" })
export const VerifyPage: FunctionalComponent = () => h(CodePage, { kind: "verify-email" })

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
