/* What Ask needs from hosted access: whether it is on, verified, and how to describe a refusal. React's
   AskAccessProvider renders `controls` and `footer` as elements; here they are data the panel draws:
   `challenge` (the Turnstile widget, ask-challenge.svelte) and `remainingTries`. */
import type { AskPermission, startAgent } from "./agent"
import type { AskMetadata } from "./ask-contract"

export const unavailableMessage = "Live Ask is unavailable right now."

export type AskAccess = {
  enabled: boolean
  status: "checking" | "ready" | "unavailable"
  waitMessage?: string
  challenge?: { key: number; endpoint: string; siteKey: string; onResult(ready: boolean): void }
  describeError?(problem: unknown): string | undefined
  remainingTries?(metadata: readonly (AskMetadata | undefined)[], problem: unknown): number | undefined
  example?: {
    label: string
    request: string
    run(bridge: NonNullable<ReturnType<typeof startAgent>>, path: string, signal: AbortSignal, permission: AskPermission): Promise<string>
  }
}

export type AskAvailability = { available: boolean; verified?: boolean; siteKey?: string | null; remainingTries?: number }

type Turnstile = {
  render(node: HTMLElement, options: {
    sitekey: string
    action: "ask"
    appearance: "interaction-only"
    theme: "auto"
    size: "flexible"
    "response-field": false
    callback(token: string): void
    "error-callback"(): boolean
  }): string
  remove(id: string): void
}

let turnstileScript: Promise<Turnstile> | undefined
export function loadTurnstile() {
  const api = (window as Window & { turnstile?: Turnstile }).turnstile
  if (api) return Promise.resolve(api)
  turnstileScript ??= new Promise<Turnstile>((resolve, reject) => {
    const src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    const existing = document.querySelector<HTMLScriptElement>('script[src="' + src + '"]')
    const script = existing ?? document.createElement("script")
    script.src = src
    script.async = true
    const fail = () => {
      clearTimeout(timeout)
      if (!existing) script.remove()
      turnstileScript = undefined
      reject(new Error(unavailableMessage))
    }
    const timeout = window.setTimeout(fail, 12_000)
    script.addEventListener("load", () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile
      if (!api) return fail()
      clearTimeout(timeout)
      resolve(api)
    }, { once: true })
    script.addEventListener("error", fail, { once: true })
    if (!existing) document.head.append(script)
  })
  return turnstileScript
}
