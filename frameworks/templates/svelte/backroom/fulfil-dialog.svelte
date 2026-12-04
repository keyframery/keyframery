<script lang="ts">
  import { Truck } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Switch } from "$lib/components/keyframery/switch"
  import type { Order } from "./data"
  import { plural } from "./format"
  import { Choice, icon, itemsIn, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { order, onClose }: { order: Order | null; onClose: () => void } = $props()
  const CARRIERS = [
    { value: "An Post", label: "An Post, tracked" },
    { value: "DHL", label: "DHL Express" },
    { value: "DPD", label: "DPD" },
  ]

  const { actions } = useStore()
  let carrier = $state("An Post")
  let tracking = $state("")
  let notify = $state(true)
  let error = $state<string | null>(null)
  $effect(() => {
    if (!order) return
    carrier = order.address.country === "Ireland" ? "An Post" : "DHL"
    tracking = ""
    notify = true
    error = null
  })
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    if (!order) return
    const value = tracking.trim().toUpperCase()
    if (value.length < 8) {
        error = "Enter the tracking number from the label: at least 8 letters and digits."
        return
      }
    actions.fulfilOrder(order.number, { carrier, tracking: value, notify })
    onClose()
  }
</script>

<Dialog bind:open={() => !!order, (open) => { if (!open) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:460px]">
    <form onsubmit={submit} class="flex flex-col gap-5" novalidate>
      <DialogHeader>
        <DialogTitle>Fulfil order #{order?.number}</DialogTitle>
        <DialogDescription>{order ? `${plural(itemsIn(order), "print")} to ${order.address.city}, ${order.address.country}.` : ""}</DialogDescription>
      </DialogHeader>
      <LabelledField label="Carrier">
        <Choice label="Carrier" value={carrier} onChange={(next) => { carrier = next }} options={CARRIERS} />
      </LabelledField>
      <LabelledField label="Tracking number" error={error} hint="From the shipping label.">
        <Input value={tracking} data-autofocus autocomplete="off" spellcheck={false} placeholder={carrier === "An Post" ? "CE123456789IE" : "1234567890"} onValueChange={(next) => {
            tracking = next
            error = null
          }} />
      </LabelledField>
      <label class="flex items-center justify-between gap-4 text-[13px]">
        <span class="flex flex-col gap-0.5">
          <span class="font-medium">Email the customer</span>
          <span class="text-[12px] text-muted-foreground">Sends the tracking link.</span>
        </span>
        <Switch checked={notify} onCheckedChange={(next) => notify = next === true} />
      </label>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit">
          <Truck {...icon} />
          Fulfil order
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
