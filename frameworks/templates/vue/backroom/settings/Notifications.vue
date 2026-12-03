<script setup lang="ts">
import { computed, ref } from "vue"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { NumberInput, NumberInputControl, NumberInputDecrement, NumberInputGroup, NumberInputIncrement } from "@/components/keyframery/number-input"
import { Switch } from "@/components/keyframery/switch"
import type { StoreSettings } from "../data"
import { me, useStore } from "../store"
import FormCard from "./FormCard.vue"

defineOptions({ inheritAttrs: false })
const NOTICES: { key: keyof StoreSettings["notifications"]; title: string; hint: string }[] = [
  { key: "newOrder", title: "New orders", hint: "An email for every order, with what to pack." },
  { key: "lowStock", title: "Low stock", hint: "When a size or frame falls to the low-stock level." },
  { key: "refunds", title: "Refunds and disputes", hint: "When money goes back to a customer, or a payment is disputed." },
  { key: "weeklySummary", title: "Weekly summary", hint: "Monday morning: last week's sales, best sellers and stock." },
]

const { state, actions } = useStore()
const n = computed(() => state.settings.notifications)
const lowAt = ref<number | null>(state.settings.lowStockAt)

function saveLevel() {
  if (lowAt.value !== null) actions.updateSettings({ lowStockAt: lowAt.value }, "Low-stock level saved")
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Email me about</CardTitle>
      <CardDescription>Sent to {{ me(state)?.email }}. Changes save as you make them.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col divide-y divide-border">
      <label v-for="notice in NOTICES" :key="notice.key" class="flex items-center justify-between gap-4 py-3.5 text-[13px] first:pt-0 last:pb-0">
        <span class="flex flex-col gap-0.5">
          <span class="font-medium">{{ notice.title }}</span>
          <span class="text-[12px] text-muted-foreground">{{ notice.hint }}</span>
        </span>
        <Switch :checked="n[notice.key]" @checked-change="(next) => actions.updateSettings({ notifications: { ...n, [notice.key]: next === true } }, `${notice.title}: ${next ? 'on' : 'off'}`)" />
      </label>
    </CardContent>
  </Card>
  <FormCard
    title="Low-stock level"
    description="A size or frame at or under this many counts as running low, here and in the email."
    :dirty="lowAt !== state.settings.lowStockAt && lowAt !== null"
    @save="saveLevel"
    resettable @reset="lowAt = state.settings.lowStockAt"
  >
    <NumberInput v-model:value="lowAt" :min="0" :max="50" :step="1" class="w-40">
      <NumberInputGroup>
        <NumberInputDecrement aria-label="Lower" />
        <NumberInputControl aria-label="Low-stock level" />
        <NumberInputIncrement aria-label="Higher" />
      </NumberInputGroup>
    </NumberInput>
  </FormCard>
</template>
