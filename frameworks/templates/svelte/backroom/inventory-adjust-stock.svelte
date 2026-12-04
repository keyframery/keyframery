<script lang="ts">
  import { onMount } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { NumberInput, NumberInputControl, NumberInputGroup } from "$lib/components/keyframery/number-input"
  import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "$lib/components/keyframery/popover"
  import { cn } from "$lib/utils"

  import { currentAsk, subscribeAsk } from "./agent"
  import { count, day } from "./format"
  import { REASONS, stockAfter, type InventoryRow } from "./inventory"
  import { Choice, LabelledField } from "./kit"
  import { type StockReason, useStore } from "./store.svelte"

  let { row, open, onOpenChange }: { row: InventoryRow; open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const { actions } = useStore()
  let reason = $state<StockReason>("received")
  let quantity = $state<number | null>(null)
  let error = $state<string | null>(null)

  $effect.pre(() => {
    if (!open) return
    reason = row.incomingUnits ? "received" : "recount"
    quantity = row.incomingUnits || row.available
    error = null
  })

  const meta = $derived(REASONS.find((r) => r.value === reason)!)
  const to = $derived(quantity === null ? row.available : stockAfter(row.available, reason, quantity))
  const name = $derived(`${row.product.name}, ${row.title}`)
  const matchingShipment = $derived(reason === "received" ? row.incoming.find((i) => i.quantity === quantity) : undefined)
  const options = REASONS.map(({ value, label }) => ({ value, label }))

  function setReason(value: string) {
    reason = value as StockReason
    quantity = value === "recount" ? row.available : value === "received" && row.incomingUnits ? row.incomingUnits : 1
    error = null
  }

  /* While the assistant waits for the person to allow a change (a decrease asks first), focus moving to that
     question and the press on Allow must not close the popover: the approved Save needs its form in the page.
     It stays put until a moment after the answer, then closes on Save as usual. */
  let asking = $state(false)
  onMount(() =>
    subscribeAsk(() => {
      if (currentAsk()) asking = true
      else setTimeout(() => (asking = false))
    }),
  )

  function save(event: SubmitEvent) {
    event.preventDefault()
    if (quantity === null) {
      error = "Enter a number."
      return
    }
    if (to === row.available) {
      error = reason === "recount" ? "That's the number in stock already." : "Enter a number other than 0."
      return
    }
    /* Receiving exactly a shipment's quantity books that shipment in. */
    const amount = Math.abs(Math.round(quantity))
    const shipment = reason === "received" ? row.incoming.find((i) => i.quantity === amount) : undefined
    actions.adjustStock(row.variant.id, reason, quantity, shipment?.id)
    onOpenChange(false)
  }
</script>

<span class="flex items-center justify-end gap-2">
  {#if row.level !== "ok"}
    <Badge variant="outline" class={row.level === "out" ? "text-destructive" : ""}>
      <span aria-hidden="true" class={cn("size-1.5 rounded-full", row.level === "out" ? "bg-destructive" : "bg-[var(--chart-4)]")}></span>
      {row.level === "out" ? "Out" : "Low"}
    </Badge>
  {/if}
  <Popover {open} {onOpenChange} dismissible={!asking}>
    <PopoverTrigger aria-label={`Adjust stock, ${name}, ${row.available} available`}>
      {#snippet render({ props, state, children })}
        <Button {...props} size="sm" class={cn(typeof props.class === "string" ? props.class : undefined, "min-w-14 justify-end px-2.5 tabular-nums")}>
          {@render children?.(state)}
        </Button>
      {/snippet}
      {count(row.available)}
    </PopoverTrigger>
    <PopoverContent align="end" class="w-[min(320px,calc(100vw-16px))]">
      <form onsubmit={save} novalidate class="flex flex-col gap-4">
        <div class="flex flex-col gap-1">
          <PopoverTitle class="text-[14px] font-semibold">Adjust stock</PopoverTitle>
          <PopoverDescription class="text-[12px] text-muted-foreground">{name}</PopoverDescription>
        </div>
        <LabelledField label="Reason">
          <Choice label="Reason" value={reason} onChange={setReason} {options} />
        </LabelledField>
        <LabelledField
          label={meta.field}
          hint={matchingShipment ? `Books in the ${quantity} due ${day(matchingShipment.expected)}.` : meta.hint}
          {error}
        >
          <NumberInput value={quantity} min={reason === "correction" ? undefined : 0} step={1} onValueChange={(next) => { quantity = next; error = null }}>
            <NumberInputGroup><NumberInputControl aria-label={meta.field} /></NumberInputGroup>
          </NumberInput>
        </LabelledField>
        <div class="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span class="text-[12px] text-muted-foreground tabular-nums" aria-live="polite">
            {count(row.available)} → <span class={cn("font-medium", to === row.available ? "" : "text-foreground")}>{count(to)}</span> available
          </span>
          <span class="flex items-center gap-2">
            <Button size="sm" variant="ghost" onclick={() => onOpenChange(false)}>Cancel</Button>
            <Button size="sm" variant="primary" type="submit" data-agent-confirm={to < row.available ? `Takes stock away from ${name}` : undefined}>Save</Button>
          </span>
        </div>
      </form>
    </PopoverContent>
  </Popover>
</span>
