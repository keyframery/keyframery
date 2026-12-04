<script setup lang="ts">
import { computed, shallowRef } from "vue"
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import type { Order } from "../data"
import { money } from "../format"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })

const CANCEL_REASONS = ["The customer changed their mind", "Out of stock", "Payment declined", "Suspected fraud", "Other"].map((value) => ({ value, label: value }))

const { order, onClose } = defineProps<{ order: Order | null; onClose: () => void }>()
const { actions } = useStore()
const reason = shallowRef(CANCEL_REASONS[0].value)
const paid = computed(() => order?.payment === "paid")
function cancelOrder() {
  if (order) actions.cancelOrder(order.number, reason.value)
  onClose()
}
</script>

<template>
  <AlertDialog :open="!!order" @open-change="(open: boolean) => !open && onClose()">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Cancel order #{{ order?.number }}?</AlertDialogTitle>
        <AlertDialogDescription>{{ paid ? `The ${order ? money(order.total) : ""} payment goes back to the customer in full.` : "Its payment is voided." }} This can't be undone.</AlertDialogDescription>
      </AlertDialogHeader>
      <LabelledField label="Reason"><Choice label="Reason for cancelling" :value="reason" @change="reason = $event" :options="CANCEL_REASONS" /></LabelledField>
      <AlertDialogFooter>
        <AlertDialogClose>Keep order</AlertDialogClose>
        <AlertDialogClose
          variant="destructive"
          :data-agent-confirm="`Cancels order #${order?.number}`"
          @click="cancelOrder"
        >Cancel order</AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
