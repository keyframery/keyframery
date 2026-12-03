<script lang="ts">
  import { SlidersHorizontal } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { NumberInput, NumberInputControl, NumberInputGroup } from "$lib/components/keyframery/number-input"
  import { Switch } from "$lib/components/keyframery/switch"

  import type { InventoryRow } from "./inventory"
  import { icon, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { row, onClose }: { row: InventoryRow | null; onClose: () => void } = $props()
  const store = useStore()
  const { actions } = store
  let own = $state(false)
  let value = $state<number | null>(null)

  $effect.pre(() => {
    if (!row) return
    own = row.ownAlert
    value = row.alertAt
  })

  function save(event: SubmitEvent) {
    event.preventDefault()
    if (!row) return
    actions.setLowStockAt(row.variant.id, own ? (value ?? 0) : null)
    onClose()
  }
</script>

<Dialog open={!!row} onOpenChange={(open) => { if (!open) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:440px]">
    <form onsubmit={save} novalidate class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Low-stock level</DialogTitle>
        <DialogDescription>{row ? `${row.product.name}, ${row.title}. At this many or fewer, it shows as running low and you get a notification.` : ""}</DialogDescription>
      </DialogHeader>
      <label class="flex items-center justify-between gap-4 text-[13px]">
        <span class="flex flex-col gap-0.5">
          <span class="font-medium">Its own level</span>
          <span class="text-[12px] text-muted-foreground">Off: the store's setting, {store.state.settings.lowStockAt} or fewer.</span>
        </span>
        <Switch checked={own} onCheckedChange={(next) => { own = next === true }} aria-label="Use its own low-stock level" />
      </label>
      {#if own}
        <LabelledField label="Running low at">
          <NumberInput bind:value min={0} max={99} step={1}>
            <NumberInputGroup><NumberInputControl aria-label="Running low at" /></NumberInputGroup>
          </NumberInput>
        </LabelledField>
      {/if}
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit"><SlidersHorizontal {...icon} /> Save level</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
