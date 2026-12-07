<script setup lang="ts">
/* Larkspur's calendar mark, shared by the workspace switcher and standalone pages. */
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ size?: "sm" | "md" }>(), { size: "md" })
</script>

<template>
  <span aria-hidden="true" :class="cn('grid shrink-0 place-items-center bg-[#18483f] text-[#e5f7ef] ring-1 ring-black/10 dark:ring-white/15', size === 'sm' ? 'size-6 rounded-[7px]' : 'size-8 rounded-[9px]')">
    <svg viewBox="0 0 20 20" :width="size === 'sm' ? 14 : 18" :height="size === 'sm' ? 14 : 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="5" width="14" height="12" rx="2" />
      <path d="M6.5 3v4m7-4v4M3 9h14m-9.5 4 1.5 1.5 3.5-3.5" />
    </svg>
  </span>
</template>
