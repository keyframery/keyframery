import { createHash, createHmac, timingSafeEqual } from "node:crypto"

export const TURN_MS = 5 * 60_000
type TaskContinuation = { prompt: string; step: number; tokens: number; expires: number }

export function parseTask(value: unknown): TaskContinuation | undefined {
  if (!value || typeof value !== "object") return
  const { prompt, step, tokens, expires } = value as Partial<TaskContinuation>
  if (typeof prompt === "string" && typeof step === "number" && Number.isSafeInteger(step) && step > 0 &&
      typeof tokens === "number" && Number.isSafeInteger(tokens) && tokens >= 0 &&
      typeof expires === "number" && Number.isSafeInteger(expires) && expires > 0) return { prompt, step, tokens, expires }
}

export function promptCode(userId: string, text: string) {
  return createHash("sha256").update(JSON.stringify([userId, text])).digest("base64url")
}

export function signPayload(key: Buffer | string, purpose: string, value: unknown) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url")
  const signature = createHmac("sha256", key).update(purpose + "." + payload).digest("base64url")
  return payload + "." + signature
}

export function readSignedPayload<T>(key: Buffer | string, purpose: string, token: string | undefined, parse: (value: unknown) => T | undefined): T | undefined {
  if (!token || token.length > 4096) return
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra !== undefined || !/^[\w-]{43}$/.test(signature)) return
  const expected = createHmac("sha256", key).update(purpose + "." + payload).digest()
  const actual = Buffer.from(signature, "base64url")
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return
  try {
    return parse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")))
  } catch {
    return
  }
}
