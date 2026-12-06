/**
 * Frontdesk's in-memory identity adapter. The sample credentials and one-use
 * challenges are for the preview. Replace the exported adapter and the session
 * actions in store.tsx when connecting a provider.
 *
 * - Auth.js: invoke your server-side signIn/signOut entry points and read the
 *   authenticated session on the server. Route challenge and recovery flows
 *   through the identity provider.
 * - Clerk: delegate sign-in, sign-up and each verification step to Clerk's flows.
 *   Activate the resulting session before importing the member into this store.
 * - Supabase: delegate to the Auth client and map its authenticated user and
 *   session into Frontdesk. Finish reset and verification on the auth callback.
 * - Firebase: delegate to Firebase Authentication; finish verification and
 *   password resets with the provider's action code and observe session changes.
 *
 * Keep permissions authoritative on the server in any connected deployment.
 */

import type { Member } from "./data"
import type { State } from "./store"

export const DEMO_PASSWORD = "tideline-2026"
export const DEMO_CODE = "246810"

export const passwordRules = [
  { label: "8 characters", test: (password: string) => password.length >= 8 },
  { label: "A number", test: (password: string) => /\d/.test(password) },
  { label: "A symbol", test: (password: string) => /[^\w\s]/.test(password) },
] as const

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

/** Used by the mock adapter and Settings › Security. */
export const checkPassword = (state: State, email: string, password: string) => password === (state.passwords[email.trim().toLowerCase()] ?? DEMO_PASSWORD)

type Failure = { ok: false; field?: string; error: string }
type Result<T = object> = ({ ok: true } & T) | Failure
type ChallengeKind = "two-step" | "verify-email" | "reset"
type Challenge = { memberId: string; kind: ChallengeKind; expiresAt: number }

export interface AuthService {
  signIn(state: State, email: string, password: string): Promise<Result<{ memberId: string; challenge?: string; verification?: string }>>
  register(state: State, email: string): Promise<Result>
  issueVerification(memberId: string): string
  challengeMember(state: State, token: string, kind: ChallengeKind): Member | undefined
  verifyCode(state: State, token: string, code: string, kind: "two-step" | "verify-email"): Promise<Result<{ memberId: string }>>
  resendCode(state: State, token: string, kind: "two-step" | "verify-email"): Promise<Result>
  requestReset(state: State, email: string): Promise<Result<{ token?: string }>>
  resetPassword(state: State, token: string): Promise<Result<{ email: string }>>
  unlock(state: State, password: string): Promise<Result>
}

const wait = (ms = 450) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const challengeLifetime: Record<ChallengeKind, number> = { "two-step": 5, "verify-email": 30, reset: 60 }

export function createMockAuthService(): AuthService {
  const challenges = new Map<string, Challenge>()
  function issue(memberId: string, kind: ChallengeKind) {
    const now = Date.now()
    for (const [token, challenge] of challenges) {
      if (challenge.expiresAt <= now || (challenge.memberId === memberId && challenge.kind === kind)) challenges.delete(token)
    }
    const token = globalThis.crypto.randomUUID()
    challenges.set(token, { memberId, kind, expiresAt: now + challengeLifetime[kind] * 60_000 })
    return token
  }
  function challengeMember(state: State, token: string, kind: ChallengeKind) {
    const challenge = challenges.get(token)
    if (challenge?.kind !== kind || challenge.expiresAt <= Date.now()) return undefined
    const expectedStatus = kind === "verify-email" ? "unverified" : "active"
    return state.team.find((member) => member.id === challenge.memberId && member.status === expectedStatus)
  }

  return {
    async signIn(state, email, password) {
      await wait()
      const member = state.team.find((person) => person.email.toLowerCase() === email.trim().toLowerCase())
      if (!member || !checkPassword(state, member.email, password)) return { ok: false, error: "That email and password don't match. Check both, or reset your password." }
      if (member.status === "invited") return { ok: false, field: "email", error: "This invitation hasn't been accepted yet." }
      if (member.status === "unverified") return { ok: true, memberId: member.id, verification: issue(member.id, "verify-email") }
      const needsCode = state.account.twoStep && (state.session?.memberId ?? state.lastMemberId) === member.id
      return { ok: true, memberId: member.id, challenge: needsCode ? issue(member.id, "two-step") : undefined }
    },
    async register(state, email) {
      await wait()
      if (state.team.some((member) => member.email.toLowerCase() === email.trim().toLowerCase())) {
        return { ok: false, field: "email", error: "There's already an account with this email. Sign in instead." }
      }
      return { ok: true }
    },
    issueVerification: (memberId) => issue(memberId, "verify-email"),
    challengeMember,
    async verifyCode(state, token, code, kind) {
      await wait()
      const member = challengeMember(state, token, kind)
      if (!member) return { ok: false, error: "This code has expired. Request a new one." }
      if (code !== DEMO_CODE) return { ok: false, error: "That code isn't right. Check it and try again." }
      challenges.delete(token)
      return { ok: true, memberId: member.id }
    },
    async resendCode(state, token, kind) {
      await wait()
      if (!challengeMember(state, token, kind)) return { ok: false, error: "This request has expired. Sign in again to get a new code." }
      const challenge = challenges.get(token)!
      challenges.set(token, { ...challenge, expiresAt: Date.now() + challengeLifetime[kind] * 60_000 })
      return { ok: true }
    },
    async requestReset(state, email) {
      await wait()
      const member = state.team.find((person) => person.email.toLowerCase() === email.trim().toLowerCase() && person.status === "active")
      return { ok: true, token: member ? issue(member.id, "reset") : undefined }
    },
    async resetPassword(state, token) {
      await wait()
      const member = challengeMember(state, token, "reset")
      if (!member) return { ok: false, error: "This link has expired. Ask for a new one." }
      challenges.delete(token)
      return { ok: true, email: member.email }
    },
    async unlock(state, password) {
      await wait()
      const member = state.session?.locked ? state.team.find((person) => person.id === state.session?.memberId) : undefined
      if (!member || !checkPassword(state, member.email, password)) return { ok: false, error: "That password doesn't match this account." }
      return { ok: true }
    },
  }
}

export const auth = createMockAuthService()
