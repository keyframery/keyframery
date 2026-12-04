<script setup lang="ts">
import { Radio } from "@/components/keyframery/radio"

defineOptions({ inheritAttrs: false })

const { value, title, hint } = defineProps<{ value: string; title: string; hint: string }>()
</script>

<template>
  <label
    class="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] transition-shadow has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)]"
  >
    <Radio :value="value" class="mt-0.5" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <span class="font-medium">{{ title }}</span><span class="text-[12px] text-muted-foreground">{{ hint }}</span>
    </span>
  </label>
</template>
