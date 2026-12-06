/* Hosted verification is independent of the app's bridge and sample store. */
import { type AskAccess, type AskAvailability, unavailableMessage } from "./ask-access"
import { askConfig } from "./ask-config"
import type { AskError } from "./ask-contract"
import { playExample } from "./ask-example"

/** `endpoint` is read when used: Frontdesk turns Ask off on public pages by passing null. */
export function createAskAccess(readEndpoint: () => string | null, open: () => boolean): AskAccess {
  let availability = $state<AskAvailability>()
  let attempt = $state(0)
  const refresh = () => {
    availability = undefined
    attempt += 1
  }
  const onResult = (verified: boolean) => {
    if (availability) availability = { ...availability, available: verified, verified }
  }

  $effect(() => {
    void attempt
    const endpoint = readEndpoint()
    if (!endpoint || !open()) return
    const controller = new AbortController()
    void fetch(endpoint, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      .then(async (response) => {
        if (!response.ok) throw new Error(unavailableMessage)
        const info: AskAvailability = await response.json()
        if (!controller.signal.aborted) availability = info
      })
      .catch(() => {
        if (!controller.signal.aborted) availability = { available: false, verified: false, siteKey: null }
      })
    return () => controller.abort()
  })

  const endpoint = $derived(readEndpoint())
  const status = $derived<AskAccess["status"]>(!endpoint || availability?.available === false ? "unavailable" : availability?.verified || (availability?.available && !availability.siteKey) ? "ready" : "checking")
  return {
    get enabled() { return endpoint !== null },
    get status() { return status },
    waitMessage: "Verifying access…",
    get challenge() {
      return open() && endpoint && status === "checking" && availability?.siteKey
        ? { key: attempt, endpoint, siteKey: availability.siteKey, onResult }
        : undefined
    },
    describeError(problem) {
      const error = problem as Partial<AskError> | undefined
      if (error?.code === "verification") {
        refresh()
        return "Please verify access and try again."
      }
      if (error?.code === "limit" && error.reason === "daily") return "You’ve used today’s Ask tries."
      if (error?.code === "limit" && error.reason !== "task") return "Ask has reached its limit for now."
    },
    remainingTries(metadata, problem) {
      const error = problem as Partial<AskError> | undefined
      const last = metadata.findLast((item) => item?.remainingTries !== undefined)
      const remaining = error?.reason === "daily" ? 0 : last?.remainingTries ?? availability?.remainingTries
      if (remaining === undefined || remaining > 3) return
      return remaining
    },
    example: { label: "Watch a recorded example", request: askConfig.suggestions[2].text, run: playExample },
  }
}
