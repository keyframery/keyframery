<script setup lang="ts">
import { onErrorCaptured, ref, watch } from "vue"

import ErrorPage from "./ErrorPage.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ resetKey: string }>()
defineSlots<{ default(): unknown }>()

const failed = ref(false)
watch(() => props.resetKey, () => { failed.value = false })
onErrorCaptured((error) => {
  if (failed.value) return
  console.error("Backroom page error:", error)
  failed.value = true
  return false
})
</script>

<template>
  <ErrorPage v-if="failed" code="500" :on-retry="() => { failed = false }" />
  <slot v-else />
</template>
