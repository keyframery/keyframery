<script setup lang="ts">
import { computed, shallowRef, watch } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/keyframery/number-input"
import type { Order } from "../data"
import { money } from "../format"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })

const REASONS = ["The customer asked", "Damaged in transit", "Wrong item sent", "Print quality", "Goodwill"].map((value) => ({ value, label: value }))

const { order, onClose } = defineProps<{ order: Order | null; onClose: () => void }>()
const { actions } = useStore()
const refundable = computed(() => order ? order.total - order.refunded : 0)
const amount = shallowRef<number | null>(null)
const reason = shallowRef(REASONS[0].value)
const error = shallowRef<string | null>(null)
watch(() => order, (opening) => {
  if (!opening) return
  amount.value = (opening.total - opening.refunded) / 100
  reason.value = REASONS[0].value
  error.value = null
}, { immediate: true })

function updateAmount(next: number | null) {
  amount.value = next
  error.value = null
}

function submit(event: SubmitEvent) {
  event.preventDefault()
  if (!order) return
  const cents = Math.round((amount.value ?? 0) * 100)
  if (cents <= 0) {
    error.value = "Enter an amount above €0."
    return
  }
  if (cents > refundable.value) {
    error.value = `You can refund up to ${money(refundable.value)}.`
    return
  }
  actions.refundOrder(order.number, cents, reason.value)
  onClose()
}
</script>

<template>
  <Dialog :open="!!order" @open-change="(open: boolean) => !open && onClose()">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:460px]">
      <form @submit="submit" class="flex flex-col gap-5" novalidate>
        <DialogHeader>
          <DialogTitle>Refund order #{{ order?.number }}</DialogTitle>
          <DialogDescription>Up to {{ money(refundable) }} can go back to the customer's card.</DialogDescription>
        </DialogHeader>
        <LabelledField label="Amount" :error="error">
          <NumberInput
            :value="amount"
            :min="0"
            :step="1"
            :format='{ style: "currency", currency: "EUR" }'
            @value-change="updateAmount"
          >
            <NumberInputGroup><NumberInputControl aria-label="Refund amount" /></NumberInputGroup>
          </NumberInput>
        </LabelledField>
        <LabelledField label="Reason"><Choice label="Reason" :value="reason" @change="reason = $event" :options="REASONS" /></LabelledField>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="destructive" type="submit" :data-agent-confirm="`Refunds money on order #${order?.number}`">Refund {{ amount ? money(Math.round(amount * 100)) : "" }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
