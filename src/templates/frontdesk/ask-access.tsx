"use client"

import * as React from "react"

import type { AskPermission, startAgent } from "./agent"
import type { AskError, AskMetadata } from "./ask-contract"
import { playExample } from "./ask-example"
import { askConfig } from "./ask-config"
import { counted } from "./format"
import { translate, useLanguage, useT } from "./i18n"

export const unavailableMessage = "Live Ask is unavailable right now."

export type AskAccess = {
  enabled: boolean
  status: "checking" | "ready" | "unavailable"
  waitMessage?: string
  controls?: React.ReactNode
  describeError?(problem: unknown): string | undefined
  footer?(metadata: readonly (AskMetadata | undefined)[], problem: unknown): React.ReactNode
  example?: {
    label: string
    request: string
    run(bridge: NonNullable<ReturnType<typeof startAgent>>, path: string, signal: AbortSignal, permission: AskPermission): Promise<string>
  }
}

export type AskAccessProps = {
  endpoint: string | null
  open: boolean
  children(access: AskAccess): React.ReactNode
}

type AskAvailability = { available: boolean; verified?: boolean; siteKey?: string | null; remainingTries?: number }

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
function loadTurnstile() {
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

function Challenge({ endpoint, siteKey, onResult }: { endpoint: string; siteKey: string; onResult: (ready: boolean) => void }) {
  const node = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const cancellation = new AbortController()
    const target = node.current
    let widget: string | undefined
    let api: Turnstile | undefined
    if (!target) return
    loadTurnstile().then((turnstile) => {
      if (cancellation.signal.aborted) return
      api = turnstile
      widget = turnstile.render(target, {
        sitekey: siteKey,
        action: "ask",
        appearance: "interaction-only",
        theme: "auto",
        size: "flexible",
        "response-field": false,
        callback(token) {
          void fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, template: "frontdesk" }),
            signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(10_000)]),
          }).then(async (response) => {
            const verified = response.ok && (await response.json() as AskAvailability).verified === true
            if (!cancellation.signal.aborted) onResult(verified)
          }).catch(() => { if (!cancellation.signal.aborted) onResult(false) })
        },
        "error-callback"() {
          if (!cancellation.signal.aborted) onResult(false)
          return true
        },
      })
    }).catch(() => { if (!cancellation.signal.aborted) onResult(false) })
    return () => {
      cancellation.abort()
      if (widget !== undefined) api?.remove(widget)
    }
  }, [endpoint, siteKey, onResult])
  return <div ref={node} />
}

/** Hosted verification is independent of the app's bridge and sample store. */
export function AskAccessProvider({ endpoint, open, children }: AskAccessProps) {
  const t = useT()
  const language = useLanguage()
  const [availability, setAvailability] = React.useState<AskAvailability>()
  const [attempt, setAttempt] = React.useState(0)
  const refresh = React.useCallback(() => {
    setAvailability(undefined)
    setAttempt((n) => n + 1)
  }, [])
  const onResult = React.useCallback((verified: boolean) => {
    setAvailability((previous) => previous && { ...previous, available: verified, verified })
  }, [])

  React.useEffect(() => {
    if (!endpoint || !open) return
    const controller = new AbortController()
    void fetch(endpoint, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      .then(async (response) => {
        if (!response.ok) throw new Error(unavailableMessage)
        const info: AskAvailability = await response.json()
        if (!controller.signal.aborted) setAvailability(info)
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailability({ available: false, verified: false, siteKey: null })
      })
    return () => controller.abort()
  }, [endpoint, open, attempt])

  const status = !endpoint || availability?.available === false ? "unavailable" : availability?.verified || (availability?.available && !availability.siteKey) ? "ready" : "checking"
  const challenge = open && endpoint && status === "checking" && availability?.siteKey
    ? <Challenge key={attempt} endpoint={endpoint} siteKey={availability.siteKey} onResult={onResult} />
    : undefined
  return children({
    enabled: endpoint !== null,
    status,
    waitMessage: t("Verifying access…"),
    controls: challenge,
    describeError(problem) {
      const error = problem as Partial<AskError> | undefined
      if (error?.code === "verification") {
        refresh()
        return t("Please verify access and try again.")
      }
      if (error?.code === "limit" && error.reason === "daily") return t("You’ve used today’s Ask tries.")
      if (error?.code === "limit" && error.reason !== "task") return t("Ask has reached its limit for now.")
    },
    footer(metadata, problem) {
      const error = problem as Partial<AskError> | undefined
      const last = metadata.findLast((item) => item?.remainingTries !== undefined)
      const remaining = error?.reason === "daily" ? 0 : last?.remainingTries ?? availability?.remainingTries
      if (remaining === undefined || remaining > 3) return
      return <p className="text-[12px] text-muted-foreground">{counted(t, remaining, "{count} try left today", "{count} tries left today")}</p>
    },
    example: {
      label: t("Watch a recorded example"),
      request: translate(language, askConfig.suggestions[2].text),
      run: async (...args) => translate(language, await playExample(...args, t("Overview"))),
    },
  })
}
