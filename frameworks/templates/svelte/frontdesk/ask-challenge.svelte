<script lang="ts">
  import { loadTurnstile } from "./ask-access"

  let { endpoint, siteKey, onResult }: { endpoint: string; siteKey: string; onResult: (ready: boolean) => void } = $props()
  let node = $state<HTMLDivElement>()

  $effect(() => {
    const cancellation = new AbortController()
    const target = node
    let widget: string | undefined
    let api: Awaited<ReturnType<typeof loadTurnstile>> | undefined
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
            const verified = response.ok && (await response.json() as { verified?: boolean }).verified === true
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
  })
</script>

<div bind:this={node}></div>
