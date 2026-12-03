<script setup lang="ts">
import { money } from "../format"
import { InlineLink } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; amount: number; to?: string; linkLabel?: string; big?: boolean }>()
defineSlots<{ default: () => unknown }>()
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5 border-border px-[var(--card-padding,1.25rem)] py-5 not-first:border-t sm:not-first:border-t-0 sm:not-first:border-s">
    <span class="text-[13px] text-muted-foreground">{{ label }}</span>
    <InlineLink
      v-if="to"
      :to="to"
      :label="linkLabel"
      :class="big ? 'self-start text-[26px] leading-tight tracking-tight tabular-nums' : 'self-start text-[20px] leading-tight tracking-tight tabular-nums'"
    >
      {{ money(amount) }}
    </InlineLink>
    <span v-else class="text-[20px] leading-tight font-semibold tracking-tight tabular-nums">{{ money(amount) }}</span>
    <span class="text-[12px] text-muted-foreground"><slot /></span>
  </div>
</template>
