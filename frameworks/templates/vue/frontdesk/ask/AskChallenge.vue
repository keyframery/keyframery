<script setup lang="ts">
/** The Turnstile check before live Ask, rendered only while access is being verified. */
import { onBeforeUnmount, onMounted, ref } from "vue"

import { loadTurnstile, type AskAvailability, type Turnstile } from "../ask-access"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ endpoint: string; siteKey: string; onResult: (ready: boolean) => void }>()
const node = ref<HTMLDivElement | null>(null)
const cancellation = new AbortController()
let widget: string | undefined
let api: Turnstile | undefined

onMounted(() => {
  const target = node.value
  if (!target) return
  loadTurnstile().then((turnstile) => {
    if (cancellation.signal.aborted) return
    api = turnstile
    widget = turnstile.render(target, {
      sitekey: props.siteKey,
      action: "ask",
      appearance: "interaction-only",
      theme: "auto",
      size: "flexible",
      "response-field": false,
      callback(token) {
        void fetch(props.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, template: "frontdesk" }),
          signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(10_000)]),
        }).then(async (response) => {
          const verified = response.ok && (await response.json() as AskAvailability).verified === true
          if (!cancellation.signal.aborted) props.onResult(verified)
        }).catch(() => { if (!cancellation.signal.aborted) props.onResult(false) })
      },
      "error-callback"() {
        if (!cancellation.signal.aborted) props.onResult(false)
        return true
      },
    })
  }).catch(() => { if (!cancellation.signal.aborted) props.onResult(false) })
})
onBeforeUnmount(() => {
  cancellation.abort()
  if (widget !== undefined) api?.remove(widget)
})
</script>

<template>
  <div ref="node" />
</template>
