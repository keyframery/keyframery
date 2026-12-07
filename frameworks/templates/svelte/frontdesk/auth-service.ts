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

import type { AuthMessage } from "./auth-strings"
import type { Member } from "./data"
import type { State } from "./store"

export const DEMO_PASSWORD = "larkspur-2026"
// Set false when you wire a real authenticator.
export const DEMO_MODE = true
export const DEMO_CODE = "246810"
/** Public fixture shared by the demo QR and both authenticator form checks. */
export const DEMO_TOTP_SECRET = "JBSWY3DPEHPK3PXP"

function demoSecret() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
  const bits = Array.from(DEMO_TOTP_SECRET, (symbol) => alphabet.indexOf(symbol).toString(2).padStart(5, "0")).join("")
  const bytes = new Uint8Array(bits.length / 8)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2)
  return bytes
}

export async function checkSecondFactor(code: string): Promise<boolean> {
  if (DEMO_MODE && code === DEMO_CODE) return true
  if (!/^\d{6}$/.test(code) || !globalThis.crypto?.subtle) return false

  const key = await crypto.subtle.importKey("raw", demoSecret(), { name: "HMAC", hash: "SHA-1" }, false, ["sign"])
  const step = Math.floor(Date.now() / 30_000)
  // A code stays usable across the boundary between two 30-second windows.
  for (const delta of [0, -1, 1]) {
    const counter = new DataView(new ArrayBuffer(8))
    counter.setBigUint64(0, BigInt(step + delta))
    const hmac = new DataView(await crypto.subtle.sign("HMAC", key, counter))
    const offset = hmac.getUint8(hmac.byteLength - 1) & 0x0f
    const value = (hmac.getUint32(offset) & 0x7fffffff) % 1_000_000
    if (String(value).padStart(6, "0") === code) return true
  }
  return false
}

export const passwordRules = [
  { label: "8 characters", test: (password: string) => password.length >= 8 },
  { label: "A number", test: (password: string) => /\d/.test(password) },
  { label: "A symbol", test: (password: string) => /[\p{P}\p{S}]/u.test(password) },
] as const

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

/** Used by the mock adapter and Settings › Security. */
export const checkPassword = (state: State, email: string, password: string) => password === (state.passwords[email.trim().toLowerCase()] ?? DEMO_PASSWORD)

/** Asks again before a sensitive change, such as turning off two-step: the current password or a valid code. */
export async function confirmIdentity(state: State, email: string, credential: string) {
  return checkPassword(state, email, credential) || await checkSecondFactor(credential).catch(() => false)
}

type Failure = { ok: false; field?: "email" | "password"; error: AuthMessage }
type Result<T = object> = ({ ok: true } & T) | Failure
type ChallengeKind = "two-step" | "verify-email" | "reset"
type Challenge = { memberId: string; kind: ChallengeKind; expiresAt: number; misses: number }

export interface AuthService {
  signIn(state: State, email: string, password: string): Promise<Result<{ memberId: string; challenge?: string; verification?: string }>>
  register(state: State, email: string): Promise<Result>
  issueVerification(memberId: string): string
  challengeMember(state: State, token: string, kind: ChallengeKind): Member | undefined
  watchChallenge(token: string, onChange: () => void): () => void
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
  const changes = new EventTarget()
  function revoke(token: string) {
    challenges.delete(token)
    changes.dispatchEvent(new Event(token))
  }
  function issue(memberId: string, kind: ChallengeKind) {
    const now = Date.now()
    for (const [token, challenge] of challenges) {
      if (challenge.expiresAt <= now || (challenge.memberId === memberId && challenge.kind === kind)) revoke(token)
    }
    const token = globalThis.crypto.randomUUID()
    challenges.set(token, { memberId, kind, expiresAt: now + challengeLifetime[kind] * 60_000, misses: 0 })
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
      const needsCode = state.accounts[member.id]?.twoStep ?? false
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
    watchChallenge(token, onChange) {
      let timer: ReturnType<typeof setTimeout> | undefined
      function refresh() {
        clearTimeout(timer)
        const remaining = (challenges.get(token)?.expiresAt ?? 0) - Date.now()
        if (remaining > 0) timer = setTimeout(refresh, remaining)
        onChange()
      }
      changes.addEventListener(token, refresh)
      refresh()
      return () => {
        clearTimeout(timer)
        changes.removeEventListener(token, refresh)
      }
    },
    async verifyCode(state, token, code, kind) {
      await wait()
      const member = challengeMember(state, token, kind)
      if (!member) return { ok: false, error: "This code has expired. Request a new one." }
      const valid = kind === "two-step" ? await checkSecondFactor(code) : DEMO_MODE && code === DEMO_CODE
      if (!challengeMember(state, token, kind)) return { ok: false, error: "This code has expired. Request a new one." }
      if (!valid) {
        const challenge = challenges.get(token)!
        challenge.misses += 1
        if (challenge.misses === 5) {
          revoke(token)
          return { ok: false, error: "Too many tries. Request a new code." }
        }
        return { ok: false, error: "That code isn't right. Check it and try again." }
      }
      revoke(token)
      return { ok: true, memberId: member.id }
    },
    async resendCode(state, token, kind) {
      await wait()
      if (!challengeMember(state, token, kind)) return { ok: false, error: "This request has expired. Sign in again to get a new code." }
      const challenge = challenges.get(token)!
      challenges.set(token, { ...challenge, expiresAt: Date.now() + challengeLifetime[kind] * 60_000 })
      changes.dispatchEvent(new Event(token))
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
      revoke(token)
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
