<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { NumberInput, NumberInputControl, NumberInputGroup } from "$lib/components/keyframery/number-input"
  import type { Order } from "./data"
  import { money } from "./format"
  import { Choice, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { order, onClose }: { order: Order | null; onClose: () => void } = $props()
  const REASONS = ["The customer asked", "Damaged in transit", "Wrong item sent", "Print quality", "Goodwill"].map((value) => ({ value, label: value }))

  const { actions } = useStore()
  const refundable = $derived(order ? order.total - order.refunded : 0)
  let amount = $state<number | null>(null)
  let reason = $state(REASONS[0].value)
  let error = $state<string | null>(null)
  $effect(() => {
    if (!order) return
    amount = (order.total - order.refunded) / 100
    reason = REASONS[0].value
    error = null
  })
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    if (!order) return
    const cents = Math.round((amount ?? 0) * 100)
    if (cents <= 0) {
        error = "Enter an amount above €0."
        return
      }
    if (cents > refundable) {
        error = `You can refund up to ${money(refundable)}.`
        return
      }
    actions.refundOrder(order.number, cents, reason)
    onClose()
  }
</script>

<Dialog bind:open={() => !!order, (open) => { if (!open) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:460px]">
    <form onsubmit={submit} class="flex flex-col gap-5" novalidate>
      <DialogHeader>
        <DialogTitle>Refund order #{order?.number}</DialogTitle>
        <DialogDescription>Up to {money(refundable)} can go back to the customer's card.</DialogDescription>
      </DialogHeader>
      <LabelledField label="Amount" error={error}>
        <NumberInput value={amount} min={0} step={1} format={{ style: "currency", currency: "EUR" }} onValueChange={(next) => {
            amount = next
            error = null
          }}>
          <NumberInputGroup>
            <NumberInputControl aria-label="Refund amount" />
          </NumberInputGroup>
        </NumberInput>
      </LabelledField>
      <LabelledField label="Reason">
        <Choice label="Reason" value={reason} onChange={(next) => { reason = next }} options={REASONS} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="destructive" type="submit" data-agent-confirm={`Refunds money on order #${order?.number}`}>
          Refund {amount ? money(Math.round(amount * 100)) : ""}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
