<script setup lang="ts">
/** Ask around Frontdesk: the session, the bottom-corner widget and the Agent Pointer. */
import { provideAskViewport } from "../ask-viewport"
import { provideAsk } from "../ask"
import AskPointer from "./AskPointer.vue"
import AskWidget from "./AskWidget.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ endpoint: string | null; available: boolean }>()
provideAskViewport()
provideAsk(() => props.endpoint, () => props.available)
</script>

<template>
  <slot />
  <AskWidget />
  <AskPointer />
</template>
