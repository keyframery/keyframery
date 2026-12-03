<script lang="ts">
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import type { Order } from "./data"
  import { money } from "./format"
  import { Choice, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { order, onClose }: { order: Order | null; onClose: () => void } = $props()
  const CANCEL_REASONS = ["The customer changed their mind", "Out of stock", "Payment declined", "Suspected fraud", "Other"].map((value) => ({ value, label: value }))

  const { actions } = useStore()
  let reason = $state(CANCEL_REASONS[0].value)
  const paid = $derived(order?.payment === "paid")
</script>

<AlertDialog bind:open={() => !!order, (open) => { if (!open) onClose() }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Cancel order #{order?.number}?</AlertDialogTitle>
      <AlertDialogDescription>
        {paid ? `The ${order ? money(order.total) : ""} payment goes back to the customer in full.` : "Its payment is voided."} This can't be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <LabelledField label="Reason">
      <Choice label="Reason for cancelling" value={reason} onChange={(next) => { reason = next }} options={CANCEL_REASONS} />
    </LabelledField>
    <AlertDialogFooter>
      <AlertDialogClose>Keep order</AlertDialogClose>
      <AlertDialogClose variant="destructive" data-agent-confirm={`Cancels order #${order?.number}`} onclick={() => {
          if (order) actions.cancelOrder(order.number, reason)
          onClose()
        }}>
        Cancel order
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
