"use client"

import * as React from "react"

import { unavailableMessage, type AskAccessProps } from "@/templates/backroom/ask-access"
import { playReceipt } from "./ask-example"
import type { AskAvailability, HostedAskError, HostedAskMetadata } from "./contract"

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

declare global {
  interface Window { turnstile?: Turnstile }
}

let turnstileScript: Promise<Turnstile> | undefined
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  turnstileScript ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    script.async = true
    const fail = () => {
      clearTimeout(timeout)
      script.remove()
      turnstileScript = undefined
      reject(new Error(unavailableMessage))
    }
    const timeout = window.setTimeout(fail, 12_000)
    script.onload = () => {
      if (!window.turnstile) return fail()
      clearTimeout(timeout)
      resolve(window.turnstile)
    }
    script.onerror = fail
    document.head.append(script)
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
            body: JSON.stringify({ token }),
            signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(10_000)]),
          }).then(async (response) => {
            const verified = response.ok && (await response.json() as AskAvailability).verified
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
export function HostedAskAccess({ endpoint, open, children }: AskAccessProps) {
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

  const status = !endpoint || availability?.available === false ? "unavailable" : availability?.verified ? "ready" : "checking"
  const challenge = open && endpoint && status === "checking" && availability?.siteKey
    ? <Challenge key={attempt} endpoint={endpoint} siteKey={availability.siteKey} onResult={onResult} />
    : undefined
  return children({
    enabled: endpoint !== null,
    status,
    waitMessage: "Verifying access…",
    controls: challenge,
    describeError(problem) {
      const error = problem as Partial<HostedAskError> | undefined
      if (error?.code === "verification") {
        refresh()
        return "Please verify access and try again."
      }
      if (error?.code === "limit" && error.reason === "daily") return "You’ve used today’s Ask tries."
      if (error?.code === "limit" && error.reason !== "task") return "Ask has reached its limit for now."
    },
    footer(metadata, problem) {
      const error = problem as Partial<HostedAskError> | undefined
      const last = (metadata as readonly (HostedAskMetadata | undefined)[]).findLast((item) => item?.remainingTries !== undefined)
      const remaining = error?.reason === "daily" ? 0 : last?.remainingTries ?? availability?.remainingTries
      if (remaining === undefined || remaining > 3) return
      return <p className="text-[12px] text-muted-foreground">{remaining} {remaining === 1 ? "try" : "tries"} left today</p>
    },
    example: { label: "Watch a recorded example", request: "Receive 12 Pebble shore frames", run: playReceipt },
  })
}
