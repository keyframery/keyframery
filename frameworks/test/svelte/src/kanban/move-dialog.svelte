<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "$lib/components/keyframery/dialog"
  import { useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import Choice from "./choice.svelte"
  import { destinationOptions, sameFields } from "./fixture"

  let { ids, close }: { ids: string[]; close: () => void } = $props()
  const board = useKanban()
  const model = useKanbanState((state) => [state.value, state.visibleCardIds, state.wipMode, state.message] as const, sameFields)
  const [value, visible, wipMode, message] = $derived($model)
  const origin = $derived(value.columnOrder.find((id) => value.cardOrder[id].includes(ids[0])))
  const options = $derived(destinationOptions(value, ids, wipMode, visible ? origin : undefined))
  let column = $state(untrack(() => options.find((option) => option.id === origin && !option.disabled)?.id ?? options.find((option) => !option.disabled)?.id ?? ""))
  let position = $state("bottom")
  let anchor = $state("")
  let denied = $state(false)
  const targetIds = $derived((value.cardOrder[column] ?? []).filter((id) => !ids.includes(id)))
  const targetCard = $derived(targetIds.includes(anchor) ? anchor : targetIds[0])
  const index = $derived(position === "top" ? 0 : position === "after" && targetCard ? targetIds.indexOf(targetCard) + 1 : undefined)
  const current = $derived(options.find((option) => option.id === column))
</script>

<Dialog open onOpenChange={(open) => { if (!open) close() }}>
  <DialogContent finalFocus="none" data-kanban-move-dialog="true">
    <DialogTitle>{ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards`}</DialogTitle>
    <DialogDescription>Choose where the work goes next.</DialogDescription>
    <div class="grid gap-4">
      <Choice name="Destination" value={column} items={options} onChange={(id) => { denied = false; column = id }} />
      {#if !visible}
        <SegmentedControl aria-label="Position" value={position} onValueChange={(next) => { if (next) position = next }}>
          <SegmentedControlItem value="top">Top</SegmentedControlItem>
          <SegmentedControlItem value="bottom">Bottom</SegmentedControlItem>
          <SegmentedControlItem value="after" disabled={!targetIds.length}>After card</SegmentedControlItem>
        </SegmentedControl>
      {/if}
      {#if !visible && position === "after" && targetCard}
        <Choice name="After card" value={targetCard} items={targetIds.map((id) => ({ id, title: `${id} · ${value.cards[id].title}` }))} onChange={(id) => { anchor = id }} />
      {/if}
      {#if current}
        <p data-kanban-move-projection="true" data-over={current.limit !== undefined && current.projected > current.limit ? "" : undefined} class="text-xs text-muted-foreground">
          {current.disabled ? "Destination is full." : `${current.projected}${current.limit === undefined ? "" : ` / ${current.limit}`} cards after move`}
        </p>
      {/if}
      {#if denied}<p role="alert" class="text-xs text-destructive">{message}</p>{/if}
    </div>
    <DialogFooter>
      <DialogClose>Cancel</DialogClose>
      <Button variant="primary" disabled={!current || current.disabled} onclick={(event) => {
        if (board.moveCards(ids, column, visible ? undefined : index, event)) close()
        else denied = true
      }}>Move</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
