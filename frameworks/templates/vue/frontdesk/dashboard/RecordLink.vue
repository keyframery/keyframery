<script setup lang="ts">
import { InlineLink } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ to: string }>()
</script>

<template>
  <InlineLink :to="to" class="block max-w-full truncate text-start text-[13px]">
    <span class="block truncate"><slot /></span>
  </InlineLink>
</template>
