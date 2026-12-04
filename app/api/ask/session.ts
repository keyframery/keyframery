import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { z } from "zod"

const DEV_SITE_KEY = "1x00000000000000000000AA"
const DEV_SECRET_KEY = "1x0000000000000000000000000000000AA"
const DEV_SIGNING_KEY = randomBytes(32)
const PASS_MS = 30 * 60_000
const COOKIE_SECONDS = 24 * 60 * 60
export const COOKIE = "kf_ask"
export const TURN_MS = 5 * 60_000

const id = z.string().uuid()
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const integer = z.number().int().nonnegative()
const sessionSchema = z.object({
  id,
  verifiedUntil: integer,
  expires: integer,
  counts: z.object({
    day,
    tokens: integer,
    recent: z.array(z.object({ id, at: integer })).max(6),
    pending: z.object({ id, tokens: integer }).optional(),
  }).optional(),
})
export const continuationSchema = z.object({
  visitor: id,
  prompt: z.string(),
  step: integer,
  expires: integer,
})
export const receiptSchema = z.object({
  visitor: id,
  day,
  id,
  tokens: integer,
})

export type AskSession = z.infer<typeof sessionSchema>

export function askConfig() {
  if (!process.env.NEON_AI_GATEWAY_BASE_URL || !process.env.NEON_AI_GATEWAY_TOKEN) return null
  const dev = process.env.NODE_ENV !== "production"
  const configuredSecret = process.env.TURNSTILE_SECRET_KEY
  const siteKey = dev ? DEV_SITE_KEY : process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  const turnstileSecret = dev ? DEV_SECRET_KEY : configuredSecret
  if (!siteKey || !turnstileSecret) return null

  // The public Cloudflare test secret may validate a dev challenge, but cannot sign an Ask pass.
  const secret = configuredSecret === DEV_SECRET_KEY ? DEV_SIGNING_KEY : configuredSecret ?? DEV_SIGNING_KEY
  const signingKey = createHmac("sha256", secret).update("keyframery:ask:v1").digest()
  return { dev, siteKey, turnstileSecret, signingKey }
}

type Config = NonNullable<ReturnType<typeof askConfig>>
type Purpose = "session" | "continuation" | "receipt"

export function sign(config: Config, purpose: Purpose, value: unknown) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url")
  const signature = createHmac("sha256", config.signingKey).update(purpose + "." + payload).digest("base64url")
  return payload + "." + signature
}

export function readSigned<T>(config: Config, purpose: Purpose, token: string | undefined, schema: z.ZodType<T>): T | undefined {
  if (!token || token.length > 4096) return
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra !== undefined || !/^[\w-]{43}$/.test(signature)) return
  const expected = createHmac("sha256", config.signingKey).update(purpose + "." + payload).digest()
  const actual = Buffer.from(signature, "base64url")
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return
  try {
    const result = schema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")))
    return result.success ? result.data : undefined
  } catch {
    return
  }
}

export function sessionOf(config: Config, value: string | undefined, now: number) {
  const session = readSigned(config, "session", value, sessionSchema)
  return session && now < session.expires ? session : undefined
}

export function verified(session: AskSession | undefined, now: number) {
  return !!session && now < session.verifiedUntil
}

export function renewSession(id: string, now: number, previous?: AskSession): AskSession {
  return {
    id,
    verifiedUntil: now + PASS_MS,
    expires: now + COOKIE_SECONDS * 1000,
    ...(previous?.counts ? { counts: previous.counts } : {}),
  }
}

export function sessionCookie(config: Config, session: AskSession, now: number) {
  const maxAge = Math.ceil((session.expires - now) / 1000)
  return `${COOKIE}=${sign(config, "session", session)}; Path=/api/ask; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${config.dev ? "" : "; Secure"}`
}

export function visitorCode(config: Config, id: string, day: string) {
  return createHmac("sha256", config.signingKey).update(`visitor:${day}:${id}`).digest("hex").slice(0, 32)
}

export function promptCode(userId: string, text: string) {
  return createHash("sha256").update(JSON.stringify([userId, text])).digest("base64url")
}

export async function verifyTurnstile(config: Config, response: string, hostname: string, signal: AbortSignal) {
  const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: config.turnstileSecret, response }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    cache: "no-store",
  })
  if (!result.ok) throw new Error("Turnstile unavailable")
  const data = await result.json() as { success?: boolean; action?: string; hostname?: string }
  return data.success === true && (config.dev || data.action === "ask" && data.hostname === hostname)
}
