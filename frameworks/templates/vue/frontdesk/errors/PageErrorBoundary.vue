<script setup lang="ts">
/* Shows the in-shell 500 in place of a page that throws while rendering, and lets the person try again. */
import { onErrorCaptured, ref, watch } from "vue"

import ErrorPage from "./ErrorPage.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ resetKey: string }>()
defineSlots<{ default(): unknown }>()

const failed = ref(false)
watch(() => props.resetKey, () => { failed.value = false })
onErrorCaptured((error) => {
  if (failed.value) return
  console.error("Frontdesk page error:", error)
  failed.value = true
  return false
})
</script>

<template>
  <ErrorPage v-if="failed" code="500" :on-retry="() => { failed = false }" />
  <slot v-else />
</template>
