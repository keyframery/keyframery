<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Textarea } from "@/components/keyframery/textarea"

import type { Outcome } from "../crm-deal-stage"
import { fill } from "../crm-strings"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useStore } from "../store"

const { deal, stage } = defineProps<Outcome>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const t = useT()
const reason = ref("")
const error = ref("")
const lost = computed(() => stage.kind === "lost")
const label = computed(() => t(lost.value ? "Mark lost" : "Mark won"))
const outcomeLabel = computed(() => lost.value ? "lost" : "won")

function submit(event: SubmitEvent) {
  event.preventDefault()
  if (!reason.value.trim()) {
    error.value = t("Enter a reason for closing this deal.")
    return
  }
  try {
    actions.moveDeal(deal.id, stage.id, { reason: reason.value.trim() })
    emit("close")
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : t("Could not close this deal.")
  }
}
</script>

<template>
  <Dialog open @open-change="(open) => { if (!open) emit('close') }">
      <DialogBackdrop />
      <DialogContent>
        <form class="grid gap-4" @submit="submit">
          <DialogHeader>
            <DialogTitle>{{ t(lost ? "Mark deal lost" : "Mark deal won") }}</DialogTitle>
            <DialogDescription>{{ fill(t("Record why {deal} closed. The reason will be saved on the deal."), { deal: deal.name }) }}</DialogDescription>
          </DialogHeader>
          <LabelledField name="reason" :label='t(lost ? "Reason lost" : "Reason won")' :error="error">
            <Textarea :value="reason" :rows="3" @input='(event) => {
                reason = (event.target as HTMLTextAreaElement).value
                error = ""
              }' />
          </LabelledField>
          <DialogFooter>
            <DialogClose>{{ t("Cancel") }}</DialogClose>
            <Button type="submit" :variant='lost ? "destructive" : "primary"' :data-agent-confirm="`Marks ${deal.name} ${outcomeLabel} with reason: ${reason.trim()}`">
              {{ label }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
</template>
