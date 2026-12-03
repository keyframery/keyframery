<script setup lang="ts">
import { Shuffle } from "@lucide/vue"
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/keyframery/drawer"
import { Input } from "@/components/keyframery/input"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/keyframery/number-input"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Switch } from "@/components/keyframery/switch"

import { iso } from "../data"
import { COLLECTIONS, describe, type Draft, randomCode, toDraft } from "../discounts"
import type { Discount, DiscountKind } from "../extras"
import { Choice, icon, LabelledField } from "../kit"
import { useStore } from "../store"
import DateField from "./DateField.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ discount: Discount | "new" | null }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const existing = computed(() => props.discount && props.discount !== "new" ? props.discount : undefined)
const draft = ref<Draft>(toDraft())
const errors = ref<Record<string, string>>({})
watch(() => props.discount, (discount) => {
  if (!discount) return
  draft.value = toDraft(existing.value)
  errors.value = {}
}, { immediate: true })

const collections = COLLECTIONS.map((value) => ({ value, label: value === "all" ? "Every print" : value }))
const euroFormat = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const

function set(patch: Partial<Draft>) {
  draft.value = { ...draft.value, ...patch }
  errors.value = {}
}

function setKind(next: string | null) {
  if (next) set({ kind: next as DiscountKind, value: next === "shipping" ? 0 : 10 })
}

function save() {
  const current = existing.value
  const values = draft.value
  const code = values.code.trim().toUpperCase()
  const next: Record<string, string> = {}
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) next.code = "3 to 20 letters, numbers or dashes."
  else if (state.discounts.some((d) => d.code === code && d.id !== current?.id)) next.code = `${code} already exists.`
  if (values.kind === "percent" && (!values.value || values.value <= 0 || values.value > 90)) next.value = "Between 1% and 90%."
  if (values.kind === "amount" && (!values.value || values.value <= 0)) next.value = "More than €0."
  if (!values.startsAt) next.startsAt = "Choose a start date."
  if (values.endsAt && values.startsAt && values.endsAt < values.startsAt) next.endsAt = "The end comes before the start."
  if (values.limited && (!values.limit || values.limit < 1)) next.limit = "At least one use."
  errors.value = next
  if (Object.keys(next).length || !values.startsAt) return
  actions.saveDiscount(
    {
      id: current?.id ?? `d${Date.now().toString(36)}`,
      code,
      kind: values.kind,
      value: values.kind === "amount" ? Math.round((values.value ?? 0) * 100) : values.kind === "percent" ? Math.round(values.value ?? 0) : 0,
      minimum: Math.round((values.minimum ?? 0) * 100),
      appliesTo: values.appliesTo,
      startsAt: iso(Date.parse(`${values.startsAt}T00:00:00Z`)),
      endsAt: values.endsAt ? iso(Date.parse(`${values.endsAt}T23:59:00Z`)) : undefined,
      limit: values.limited ? (values.limit ?? null) : null,
      used: current?.used ?? 0,
      paused: current?.paused ?? false,
    },
    !current,
  )
  emit("close")
}

const preview = computed(() => {
  const { kind, value, minimum, appliesTo } = draft.value
  return describe({ kind, value: kind === "amount" ? Math.round((value ?? 0) * 100) : (value ?? 0), minimum: Math.round((minimum ?? 0) * 100), appliesTo })
})
</script>

<template>
  <Drawer :open="!!discount" side="end" @update:open="(open) => !open && emit('close')">
    <DrawerBackdrop />
    <DrawerContent :aria-label="existing ? `Edit ${existing.code}` : 'Create discount'" class="[--drawer-width:440px]">
      <form novalidate class="flex h-full min-h-0 flex-col" @submit.prevent="save">
        <DrawerHeader class="px-6 pt-6">
          <DrawerTitle>{{ existing ? `Edit ${existing.code}` : "Create discount" }}</DrawerTitle>
          <DrawerDescription>{{ draft.code ? `${draft.code.toUpperCase()}: ${preview}` : "Customers type the code at checkout." }}</DrawerDescription>
        </DrawerHeader>
        <div class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
          <LabelledField label="Code" :error="errors.code">
            <div class="flex gap-2">
              <Input
                :model-value="draft.code"
                autofocus
                :spellcheck="false"
                placeholder="WINTER25"
                class="font-mono uppercase"
                @update:model-value="(next: string) => set({ code: next.toUpperCase() })"
              />
              <Button aria-label="Make up a code" @click="set({ code: randomCode() })"><Shuffle v-bind="icon" /></Button>
            </div>
          </LabelledField>
          <LabelledField label="What it gives" :error="errors.value">
            <SegmentedControl
              aria-label="Kind of discount"
              :value="draft.kind"
              class="flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
              @value-change="setKind"
            >
              <SegmentedControlItem value="percent">Percent</SegmentedControlItem>
              <SegmentedControlItem value="amount">Amount</SegmentedControlItem>
              <SegmentedControlItem value="shipping">Free shipping</SegmentedControlItem>
            </SegmentedControl>
            <NumberInput
              v-if="draft.kind !== 'shipping'"
              :value="draft.value"
              :min="0"
              :max="draft.kind === 'percent' ? 90 : undefined"
              :step="5"
              :format="draft.kind === 'percent' ? { style: 'unit', unit: 'percent' } : euroFormat"
              class="mt-2"
              @update:value="(next) => set({ value: next })"
            >
              <NumberInputGroup>
                <NumberInputControl :aria-label="draft.kind === 'percent' ? 'Percent off' : 'Euros off'" />
              </NumberInputGroup>
            </NumberInput>
          </LabelledField>
          <div class="grid grid-cols-2 gap-3">
            <LabelledField label="Applies to">
              <Choice label="Applies to" :value="draft.appliesTo" :options="collections" @change="(next) => set({ appliesTo: next as Draft['appliesTo'] })" />
            </LabelledField>
            <LabelledField label="Order minimum">
              <NumberInput :value="draft.minimum" :min="0" :step="10" :format="euroFormat" @update:value="(next) => set({ minimum: next })">
                <NumberInputGroup><NumberInputControl aria-label="Order minimum" /></NumberInputGroup>
              </NumberInput>
            </LabelledField>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <LabelledField label="Starts" :error="errors.startsAt">
              <DateField label="Starts" :value="draft.startsAt" @update:value="(next) => set({ startsAt: next })" />
            </LabelledField>
            <LabelledField label="Ends" :error="errors.endsAt" hint="Leave empty to keep it running.">
              <DateField label="Ends" :value="draft.endsAt" :min="draft.startsAt ?? undefined" @update:value="(next) => set({ endsAt: next })" />
            </LabelledField>
          </div>
          <div class="flex flex-col gap-2.5">
            <label class="flex items-center justify-between gap-4 text-[13px]">
              <span class="flex flex-col gap-0.5">
                <span class="font-medium">Limit the number of uses</span>
                <span class="text-[12px] text-muted-foreground">Across all customers. It stops once they're used up.</span>
              </span>
              <Switch :checked="draft.limited" @update:checked="(next) => set({ limited: next === true })" />
            </label>
            <LabelledField v-if="draft.limited" label="Uses" :error="errors.limit">
              <NumberInput :value="draft.limit" :min="1" :step="10" class="w-40" @update:value="(next) => set({ limit: next })">
                <NumberInputGroup><NumberInputControl aria-label="Most uses" /></NumberInputGroup>
              </NumberInput>
            </LabelledField>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2 border-t border-border px-6 pt-4">
          <Button variant="ghost" @click="emit('close')">Cancel</Button>
          <Button variant="primary" type="submit">{{ existing ? "Save" : "Create discount" }}</Button>
        </div>
      </form>
    </DrawerContent>
  </Drawer>
</template>
