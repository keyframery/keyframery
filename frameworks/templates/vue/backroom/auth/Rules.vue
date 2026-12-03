<script setup lang="ts">
import { computed } from "vue"

import { cn } from "@/lib/utils"

import { passwordRules } from "./service"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ password: string }>()
const rules = computed(() => passwordRules.map((rule) => ({ label: rule.label, met: rule.test(props.password) })))
</script>

<template>
  <ul class="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" aria-label="Password rules">
    <li v-for="{ label, met } in rules" :key="label" :class="cn('flex items-center gap-1.5 transition-colors', met ? 'text-foreground' : 'text-muted-foreground')">
      <span aria-hidden="true" :class="cn('size-1.5 rounded-full transition-colors', met ? 'bg-[oklch(0.62_0.16_150)]' : 'bg-muted-foreground/40')" />
      {{ label }}
      <span class="sr-only">{{ met ? ', done' : ', not yet' }}</span>
    </li>
  </ul>
</template>
