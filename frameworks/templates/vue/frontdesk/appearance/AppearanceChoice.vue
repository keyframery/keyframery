<script setup lang="ts" generic="K extends 'layout' | 'skin' | 'cards' | 'width' | 'accent' | 'language'">
import { computed } from "vue"

import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { cn } from "@/lib/utils"

import { translate, useT, type Message } from "../i18n"
import { type Appearance, DEFAULT_APPEARANCE, useStore } from "../store"
import AppearanceSection from "./AppearanceSection.vue"

type Label = Message | "English" | "Español" | "العربية"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ field: K; title: Message; hint: Message; options: readonly (readonly [Appearance[K], Label])[] }>()
const { state, actions } = useStore()
const t = useT()
/* The items share the row, and so do their copies inside the key (see segmented-control). */
const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
const update = (value: Appearance[K]) => {
  actions.setAppearance(props.field === "language"
    ? { language: value as Appearance["language"], dir: value === "ar" ? "rtl" : "ltr" }
    : { [props.field]: value })
}
const rows = computed(() => props.field === "accent"
  ? [{ choices: props.options.slice(0, 3), label: translate(state.appearance.language, "Accent, first row") }, { choices: props.options.slice(3), label: translate(state.appearance.language, "Accent, second row") }]
  : [{ choices: props.options, label: t(props.title) }])
const choose = (choices: typeof props.options, value: unknown) => {
  const match = choices.find(([id]) => id === value)
  if (match) update(match[0])
}
const name = (label: Label) => label === "English" || label === "Español" || label === "العربية" ? label : t(label)
</script>

<template>
  <AppearanceSection :title="title" :hint="hint" :changed="state.appearance[field] !== DEFAULT_APPEARANCE[field]" @reset="update(DEFAULT_APPEARANCE[field])">
    <SegmentedControl v-for="row in rows" :key="row.label" :aria-label="row.label" :value="state.appearance[field]" :class="cn(fill, '[--segmented-control-item-padding:0.375rem]')" @value-change="choose(row.choices, $event)">
      <SegmentedControlItem v-for="[id, label] in row.choices" :key="id" :value="id">
        <span v-if="field === 'accent'" aria-hidden="true" :data-accent-swatch="id" class="size-2 shrink-0 rounded-full bg-[var(--fd-swatch)]" />
        {{ name(label) }}
      </SegmentedControlItem>
    </SegmentedControl>
  </AppearanceSection>
</template>
