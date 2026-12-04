<script setup lang="ts">
import { useAttrs } from "vue"
import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { cn } from "@/lib/utils"
import type { Option } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string | null; options: Option[]; disabled?: boolean; placeholder?: string }>()
const emit = defineEmits<{ change: [value: string] }>()
const attrs = useAttrs()

function choose(next: unknown) {
  if (typeof next === "string") emit("change", next)
}
</script>

<template>
  <Select :items="options" :value="value" :disabled="disabled" @value-change="choose">
    <SelectTrigger v-bind="attrs" :aria-label="label" :class="cn('w-full', attrs.class as string | undefined)">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent>
      <SelectItems :items="options" />
    </SelectContent>
  </Select>
</template>
