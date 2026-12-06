<script setup lang="ts">
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { closeDateError } from "../crm-fields"
import { fill } from "../crm-strings"
import { addDays, amountMessages, closeDateAt, parseUsd, today } from "../crm-values"
import type { Lead } from "../data"
import { useLanguage, useT } from "../i18n"
import { FrontdeskDatePicker, LabelledField } from "../kit"
import { useStore } from "../store"

const props = defineProps<{ lead: Lead; open: boolean }>()
const emit = defineEmits<{ "open-change": [open: boolean] }>()
const { actions } = useStore()
const t = useT()
const language = useLanguage()
const initialName = computed(() => fill(t("{company} · Clinic rollout"), { company: props.lead.company }))
const name = ref(initialName.value)
const amount = ref("")
const closeDate = ref<string | null>(addDays(today(), 30))
const attempted = ref(false)
const dateError = ref("")
const error = ref("")
const cleanName = computed(() => name.value.trim())
const amountValue = computed(() => parseUsd(amount.value, language.value))

watch([() => props.open, initialName], ([open, suggested]) => {
  if (!open) return
  name.value = suggested
  amount.value = ""
  closeDate.value = addDays(today(), 30)
  attempted.value = false
  dateError.value = ""
  error.value = ""
})

function submit(event: SubmitEvent) {
  event.preventDefault()
  attempted.value = true
  const dateInput = (event.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>("[data-close-date] input")
  const problem = closeDateError(closeDate.value, dateInput, language.value)
  dateError.value = problem ? t(problem) : ""
  if (!cleanName.value || amountValue.value.error || !closeDate.value || problem) return
  try {
    actions.convertLead(props.lead.id, { dealName: cleanName.value, value: amountValue.value.cents, expectedCloseAt: closeDateAt(closeDate.value) })
    emit("open-change", false)
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : t("The lead could not be converted.")
  }
}
</script>

<template>
  <Dialog :open="open" @open-change="emit('open-change', $event)">
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t("Convert lead") }}</DialogTitle>
          <DialogDescription>{{ fill(t("Convert {name} to a contact and open a deal for {company}."), { name: lead.name, company: lead.company }) }}</DialogDescription>
        </DialogHeader>
        <form @submit="submit" novalidate class="mt-4">
          <div class="grid gap-4">
            <LabelledField :label='t("Deal name")' :error='attempted && !cleanName ? t("Enter a deal name.") : undefined'>
              <Input :value="name" @input="(event) => name = (event.target as HTMLInputElement).value" required />
            </LabelledField>
            <LabelledField :label='t("Deal value (USD)")' :error="attempted && amountValue.error ? t(amountMessages[amountValue.error]) : undefined">
              <Input inputmode="decimal" dir="ltr" class="text-start" :value="amount" :placeholder='t("0.00")' @input="(event) => amount = (event.target as HTMLInputElement).value" required />
            </LabelledField>
            <LabelledField :label='t("Expected close")' :error="dateError || undefined">
              <div data-close-date class="contents">
                <FrontdeskDatePicker :label='t("Expected close")' :min="today()" :value="closeDate" @change='(value) => {
                  closeDate = value
                  dateError = ""
                }' />
              </div>
            </LabelledField>
            <template v-if="error"><p role="alert" class="text-[13px] text-destructive">{{ error }}</p></template>
          </div>
          <DialogFooter>
            <DialogClose>{{ t("Cancel") }}</DialogClose>
            <Button variant="primary" type="submit" :data-agent-confirm='`Converts ${lead.name} to a contact and opens the deal "${cleanName || initialName}".`'>
              {{ t("Convert lead") }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
</template>
