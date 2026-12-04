/* Sign in, two-step code, sign up, forgot password and reset password. Full screen, outside the
   shell, each with validation, a busy state and plain error messages.

   ─── Replace `auth` with your sign-in service ───────────────────────────────────────────────────
   Every page talks only to the `auth` object below. It checks the sample team in memory: every
   member's password is `tideline-2026`, and the two-step code is `246810`. To go live, keep the
   same five functions and call your backend (Auth.js, Clerk, Supabase, your own API) from them. */

import type { State } from "./store.svelte"

/* ------------------------------------------------------------------ the service */

export const DEMO_PASSWORD = "tideline-2026"
export const DEMO_CODE = "246810"
/** Passwords changed this session (Settings › Account, Reset password), by email. */
const changed = new Map<string, string>()
const wait = (ms = 650) => new Promise((resolve) => setTimeout(resolve, ms))

export const passwordRules = [
  { label: "8 characters", test: (p: string) => p.length >= 8 },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A symbol", test: (p: string) => /[^\w\s]/.test(p) },
]

/** Whether a password is right for an email. Used by Settings › Account too. */
export const checkPassword = (email: string, password: string) => password === (changed.get(email.toLowerCase()) ?? DEMO_PASSWORD)

type Result<T = object> = ({ ok: true } & T) | { ok: false; field?: string; error: string }

export const auth = {
  async signIn(state: State, email: string, password: string): Promise<Result<{ memberId: string; needsCode: boolean }>> {
    await wait()
    const member = state.team.find((m) => m.email === email.trim().toLowerCase())
    if (!member || !checkPassword(member.email, password)) return { ok: false, error: "That email and password don't match. Check both, or reset your password." }
    if (member.status === "invited") return { ok: false, field: "email", error: "This invitation hasn't been accepted yet. Open the link in the email." }
    return { ok: true, memberId: member.id, needsCode: state.account.twoStep }
  },
  async verifyCode(memberId: string, code: string): Promise<Result> {
    await wait(500)
    return code === DEMO_CODE && memberId ? { ok: true } : { ok: false, error: "That code isn't right, or it has expired. Codes change every 30 seconds." }
  },
  async register(state: State, _name: string, email: string, password: string): Promise<Result> {
    await wait(800)
    if (state.team.some((m) => m.email === email)) return { ok: false, field: "email", error: "There's already an account with this email. Sign in instead." }
    changed.set(email, password)
    return { ok: true }
  },
  async requestReset(email: string): Promise<Result> {
    await wait()
    // Always answer the same way, so the page doesn't reveal who has an account.
    return email ? { ok: true } : { ok: false, field: "email", error: "Enter your email." }
  },
  async resetPassword(email: string, token: string, password: string): Promise<Result> {
    await wait()
    if (token !== "demo") return { ok: false, error: "This link has expired. Ask for a new one." }
    changed.set(email.toLowerCase(), password)
    return { ok: true }
  },
  /** Settings › Account: a new password for the signed-in person. */
  setPassword(email: string, password: string) {
    changed.set(email.toLowerCase(), password)
  },
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value.trim())
