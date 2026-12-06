<script setup lang="ts">
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Radio, RadioGroup } from "@/components/keyframery/radio"

import { useDashboardFormat } from "../dashboard-widgets"
import { counted, fill } from "../format"
import { useT } from "../i18n"
import { storageUsed, useStore } from "../store"
import { useDataText } from "../team-kit"

defineProps<{ value: string }>()
const emit = defineEmits<{ change: [id: string] }>()
const { state } = useStore()
const t = useT()
const dt = useDataText()
const format = useDashboardFormat()
const choices = computed(() => state.plans.map((plan) => ({
  plan, fewSeats: plan.seats < state.team.length, littleStorage: plan.storageGb * 1e9 < storageUsed(state),
})))
</script>

<template>
  <RadioGroup :aria-label="t('Plan')" :value="value" class="grid gap-3 md:grid-cols-3" @value-change="(next: unknown) => { if (typeof next === 'string') emit('change', next) }">
    <label v-for="{ plan, fewSeats, littleStorage } in choices" :key="plan.id" :data-disabled="fewSeats || littleStorage ? '' : undefined" class="flex cursor-pointer flex-col gap-3 rounded-[12px] p-4 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
      <span class="flex items-center gap-2.5">
        <Radio :value="plan.id" :disabled="fewSeats || littleStorage" />
        <span class="font-semibold">{{ plan.name }}</span>
        <Badge v-if="plan.id === state.workspacePlanId" variant="secondary" class="ms-auto">{{ t("Current") }}</Badge>
      </span>
      <span class="flex items-baseline gap-1">
        <bdi class="text-[22px] leading-none font-semibold tracking-tight tabular-nums">{{ format.money(plan.price) }}</bdi>
        <span class="text-muted-foreground">{{ t("/ month") }}</span>
      </span>
      <span class="text-muted-foreground">{{ fewSeats ? t("Your team needs more seats.") : littleStorage ? t("Choose a plan with enough storage for your files.") : dt(plan.description) }}</span>
      <span class="mt-auto flex flex-col gap-1 border-t border-border pt-3 text-[12px]">
        <span>{{ counted(t, plan.seats, "{count} seat", "{count} seats") }}</span>
        <span>{{ fill(t("{count} GB storage"), { count: format.number(plan.storageGb) }) }}</span>
      </span>
    </label>
  </RadioGroup>
</template>
