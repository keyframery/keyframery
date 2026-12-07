<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"

import type { Ticket } from "../data"
import { Choice, LabelledField } from "../kit"
import { usePeopleT } from "../people-strings"
import { useStore } from "../store"
import { activityOrder } from "./ticket-values"

const { ticket } = defineProps<{ ticket: Ticket; open: boolean }>()
const emit = defineEmits<{ "open-change": [open: boolean]; merge: [id: string] }>()
const { state } = useStore()
const t = usePeopleT()
const target = ref<string | null>(null)
const candidates = computed(() => state.tickets.filter((row) => row.id !== ticket.id && !row.mergedIntoId && row.status !== "closed").sort(activityOrder))
const destination = computed(() => candidates.value.find((row) => row.id === target.value))

function changeOpen(next: boolean) {
  if (!next) target.value = null
  emit("open-change", next)
}
</script>

<template>
  <Dialog :open="open" @open-change="changeOpen">
    <DialogBackdrop />
    <DialogContent>
      <div class="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle>{{ t("Merge ticket #{number}", { number: ticket.number }) }}</DialogTitle>
          <DialogDescription>{{ t("Copy the conversation into another ticket and close this one. This can’t be undone.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Destination ticket')">
          <Choice :label="t('Destination ticket')" :value="target" :placeholder="t('Choose a ticket')" @change="target = $event" :options="candidates.map((row) => ({ value: row.id, label: `#${row.number} · ${row.subject}` }))" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button variant="destructive" :disabled="!destination" :data-agent-confirm="destination ? `Merges ticket #${ticket.number} into #${destination.number} and closes #${ticket.number}` : undefined" @click="destination && emit('merge', destination.id)">
            {{ t("Merge tickets") }}
          </Button>
        </DialogFooter>
      </div>
    </DialogContent>
  </Dialog>
</template>
