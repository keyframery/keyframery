<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<{ unread?: boolean }>()
</script>

<template>
  <div :class="cn('mb-1.5 flex items-center gap-3 text-[11.5px] font-medium', unread ? 'text-[var(--chart-1)]' : 'text-muted-foreground')">
    <span aria-hidden="true" :class="cn('h-px flex-1', unread ? 'bg-[var(--chart-1)] opacity-25' : 'bg-border')" />
    <span><slot /></span>
    <span aria-hidden="true" :class="cn('h-px flex-1', unread ? 'bg-[var(--chart-1)] opacity-25' : 'bg-border')" />
  </div>
</template>
