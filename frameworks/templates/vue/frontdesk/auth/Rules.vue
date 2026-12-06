<script setup lang="ts">
import { cn } from "@/lib/utils"

import { passwordRules } from "../auth-service"
import { useT } from "../i18n"

defineOptions({ inheritAttrs: false })
defineProps<{ password: string }>()
const t = useT()
</script>

<template>
  <ul class="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" :aria-label="t('Password rules')">
    <li v-for="rule in passwordRules" :key="rule.label" :class="cn('flex items-center gap-1.5 transition-colors', rule.test(password) ? 'text-foreground' : 'text-muted-foreground')">
      <span aria-hidden="true" :class="cn('size-1.5 rounded-full transition-colors', rule.test(password) ? 'bg-[oklch(0.62_0.16_150)]' : 'bg-muted-foreground/40')" />
      {{ t(rule.label) }}
      <span class="sr-only">{{ rule.test(password) ? t(", done") : t(", not yet") }}</span>
    </li>
  </ul>
</template>
