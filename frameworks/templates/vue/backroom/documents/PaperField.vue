<script setup lang="ts">
import { cn } from "@/lib/utils"

import { muted } from "./document-data"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; class?: string }>()
defineSlots<{ default: () => unknown }>()
</script>

<template>
  <div :class="cn('flex flex-col gap-0.5', $props.class)">
    <span :class="cn('text-[10.5px] font-medium tracking-wide uppercase', muted)">{{ label }}</span>
    <span class="flex flex-col"><slot /></span>
  </div>
</template>
