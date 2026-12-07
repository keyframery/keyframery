<script setup lang="ts">
import { computed, ref } from "vue"

import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Radio, RadioGroup } from "@/components/keyframery/radio"

import { money } from "../format"
import { translate, useT } from "../i18n"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const language = computed(() => state.appearance.language)
const selected = ref(state.workspacePlanId)
const plan = computed(() => state.plans.find(({ id }) => id === selected.value))
const yearly = computed(() => state.workspacePlanInterval === "yearly")
const choose = (value: unknown) => {
  if (typeof value === "string") selected.value = value
}
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:500px]">
      <div class="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle>{{ t("Change plan") }}</DialogTitle>
          <DialogDescription>{{ t("Your new plan will apply on the next bill.") }}</DialogDescription>
        </DialogHeader>
        <RadioGroup :aria-label="t('Plan')" :value="selected" class="flex flex-col gap-2" @value-change="choose">
          <label
            v-for="item in state.plans"
            :key="item.id"
            :data-disabled="item.seats < state.team.length ? '' : undefined"
            class="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50"
          >
            <Radio :value="item.id" :disabled="item.seats < state.team.length" class="mt-0.5" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="font-medium">{{ translate(language, item.name) }}</span>
              <span class="text-xs text-muted-foreground">{{ item.seats < state.team.length ? t("Your team needs more seats.") : item.description }}</span>
            </span>
            <bdi class="shrink-0 font-medium tabular-nums">{{ money(yearly ? item.yearlyPrice : item.price, language) }}</bdi>
          </label>
        </RadioGroup>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <DialogClose
            variant="primary"
            :disabled="!plan || plan.id === state.workspacePlanId || plan.seats < state.team.length"
            :data-agent-confirm="`Changes the workspace plan to ${plan?.name ?? selected}`"
            @click="plan && actions.changePlan(plan.id)"
          >
            {{ t("Switch plan") }}
          </DialogClose>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
</template>
