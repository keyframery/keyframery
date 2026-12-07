import { computed, h, ref, watch, type ComputedRef, type VNode } from "vue"

import type { Agent, AskPermission } from "./agent"
import type { AskError, AskMetadata } from "./ask-contract"
import { playExample } from "./ask-example"
import { askConfig } from "./ask-config"
import { counted } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import AskChallenge from "./ask/AskChallenge.vue"

export const unavailableMessage = "Live Ask is unavailable right now."

export type AskAccess = {
  enabled: boolean
  status: "checking" | "ready" | "unavailable"
  waitMessage?: string
  controls?: VNode
  describeError?(problem: unknown): string | undefined
  footer?(metadata: readonly (AskMetadata | undefined)[], problem: unknown): VNode | undefined
  example?: {
    label: string
    request: string
    run(bridge: Agent, path: string, signal: AbortSignal, permission: AskPermission): Promise<string>
  }
}

export type AskAvailability = { available: boolean; verified?: boolean; siteKey?: string | null; remainingTries?: number }

export type Turnstile = {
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

/** Hosted verification is independent of the app's bridge and sample store. */
export function useAskAccess(endpoint: () => string | null, open: () => boolean, available: () => boolean): ComputedRef<AskAccess> {
  const t = useT()
  const language = useLanguage()
  const availability = ref<AskAvailability>()
  const attempt = ref(0)
  const refresh = () => {
    availability.value = undefined
    attempt.value++
  }
  const onResult = (verified: boolean) => {
    if (availability.value) availability.value = { ...availability.value, available: verified, verified }
  }

  watch(endpoint, () => { availability.value = undefined }, { flush: "sync" })
  watch(() => [endpoint(), open(), attempt.value, available()] as const, ([url, isOpen, , allowed], _, onCleanup) => {
    if (!url || !isOpen || !allowed || typeof window === "undefined") return
    const controller = new AbortController()
    void fetch(url, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      .then(async (response) => {
        if (!response.ok) throw new Error(unavailableMessage)
        const info: AskAvailability = await response.json()
        if (!controller.signal.aborted) availability.value = info
      })
      .catch(() => {
        if (!controller.signal.aborted) availability.value = { available: false, verified: false, siteKey: null }
      })
    onCleanup(() => controller.abort())
  }, { immediate: true })

  return computed(() => {
    const url = endpoint()
    const info = availability.value
    const status = !url || info?.available === false ? "unavailable" : info?.verified || (info?.available && !info.siteKey) ? "ready" : "checking"
    const controls = available() && open() && url && status === "checking" && info?.siteKey
      ? h(AskChallenge, { key: attempt.value, endpoint: url, siteKey: info.siteKey, onResult })
      : undefined
    return {
      enabled: available() && url !== null,
      status,
      waitMessage: t("Verifying access…"),
      controls,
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
        const last = [...metadata].reverse().find((item) => item?.remainingTries !== undefined)
        const remaining = error?.reason === "daily" ? 0 : last?.remainingTries ?? info?.remainingTries
        if (remaining === undefined || remaining > 3) return
        return h("p", { class: "text-[12px] text-muted-foreground" }, counted(t, remaining, "{count} try left today", "{count} tries left today"))
      },
      example: {
        label: t("Watch a recorded example"),
        request: translate(language.value, askConfig.suggestions[2].text),
        run: async (...args) => translate(language.value, await playExample(...args, t("Overview"))),
      },
    }
  })
}
