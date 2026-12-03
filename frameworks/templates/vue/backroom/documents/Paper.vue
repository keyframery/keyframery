<script setup lang="ts">
import { cn } from "@/lib/utils"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; class?: string }>()
defineSlots<{ default: () => unknown }>()
</script>

<template>
  <article
    :aria-label="label"
    :class="cn(
      'flex w-full flex-col bg-card text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_8px_28px_-12px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]',
      'rounded-[6px] px-6 py-7 text-[12px] leading-[1.5] sm:aspect-[210/297] sm:w-[210mm] sm:rounded-[2px] sm:px-[16mm] sm:py-[15mm] sm:text-[11.5px]',
      'print:m-0 print:aspect-auto print:h-[297mm] print:w-[210mm] print:break-after-page print:overflow-hidden print:rounded-none print:bg-white print:px-[16mm] print:py-[15mm] print:text-[11.5px] print:text-black print:shadow-none',
      $props.class,
    )"
  >
    <slot />
  </article>
</template>
