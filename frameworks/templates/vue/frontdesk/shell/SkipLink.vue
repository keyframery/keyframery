<script setup lang="ts">
import { Button } from "@/components/keyframery/button"

import { useT } from "../i18n"

defineOptions({ inheritAttrs: false })
const t = useT()
function skip(event: MouseEvent) {
  const main = document.getElementById("content")
  if (!main) return
  event.preventDefault()
  main.focus()
}
</script>

<template>
  <Button size="sm" class="pointer-events-none fixed top-2 start-2 z-[60] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100">
    <template #render="{ props, children }">
      <a v-bind="props" href="#content" @click="skip"><component :is="children" /></a>
    </template>
    {{ t("Skip to content") }}
  </Button>
</template>
