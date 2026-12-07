<script setup lang="ts">
/* A select whose options come from data. `label` names the trigger for people and for agents. */
import { computed, useAttrs } from "vue"

import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItems, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { cn } from "@/lib/utils"

import { useListAnnouncement } from "../i18n"
import type { Option } from "../kit"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label: string; value: string | null; options: Option[]; disabled?: boolean; placeholder?: string }>()
const emit = defineEmits<{ change: [value: string] }>()
const attrs = useAttrs()
const announcement = useListAnnouncement()
const confirms = computed(() => props.options.some((option) => option.confirm))

function choose(next: unknown) {
  if (typeof next === "string") emit("change", next)
}
</script>

<template>
  <Select :announcement="announcement" :items="options" :value="value" :disabled="disabled" @value-change="choose">
    <SelectTrigger v-bind="attrs" :aria-label="label" :class="cn('w-full', attrs.class as string | undefined)">
      <SelectValue :placeholder="placeholder" />
    </SelectTrigger>
    <SelectContent>
      <template v-if="confirms">
        <SelectItem v-for="option in options" :key="option.value" :value="option.value" :label="option.label" :disabled="option.disabled" :data-agent-confirm="option.confirm">
          <SelectItemText>{{ option.label }}</SelectItemText>
          <SelectItemIndicator />
        </SelectItem>
      </template>
      <SelectItems v-else :items="options" />
    </SelectContent>
  </Select>
</template>
