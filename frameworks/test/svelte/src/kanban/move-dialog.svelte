<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "$lib/components/keyframery/dialog"
  import { useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import Choice from "./choice.svelte"

  let { ids, close }: { ids: string[]; close: () => void } = $props()
  const board = useKanban()
  const model = useKanbanState()
  const value = $derived($model.value)
  const visible = $derived($model.visibleCardIds)
  const origin = $derived(value.columnOrder.find((id) => value.cardOrder[id].includes(ids[0])))
  let column = $state(untrack(() => visible ? value.columnOrder.find((id) => id !== origin) ?? "" : origin ?? ""))
  let position = $state("bottom")
  let anchor = $state("")
  const positions = [
    { id: "top", title: "Top" }, { id: "bottom", title: "Bottom" },
    { id: "before", title: "Before card" }, { id: "after", title: "After card" },
  ]
  const targetIds = $derived((value.cardOrder[column] ?? []).filter((id) => !ids.includes(id)))
  const anchorNeeded = $derived(position === "before" || position === "after")
  const targetCard = $derived(targetIds.includes(anchor) ? anchor : targetIds[0])
  const index = $derived(position === "top" ? 0 : position === "bottom" || !targetCard ? undefined : targetIds.indexOf(targetCard) + (position === "after" ? 1 : 0))
</script>

<Dialog open onOpenChange={(open) => { if (!open) close() }}>
  <DialogContent finalFocus="none">
    <DialogTitle>{ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards`}</DialogTitle>
    <DialogDescription>Choose the column and position.</DialogDescription>
    <div class="grid gap-4">
      <Choice name="Destination" value={column} items={value.columnOrder.filter((id) => !visible || id !== origin).map((id) => value.columns[id])} onChange={(id) => { column = id }} />
      {#if !visible}<Choice name="Position" value={position} items={targetIds.length ? positions : positions.slice(0, 2)} onChange={(id) => { position = id }} />{/if}
      {#if !visible && anchorNeeded && targetCard}
        <Choice name="At card" value={targetCard} items={targetIds.map((id) => ({ id, title: `${id} · ${value.cards[id].title}` }))} onChange={(id) => { anchor = id }} />
      {/if}
    </div>
    <DialogFooter>
      <DialogClose>Cancel</DialogClose>
      <Button variant="primary" disabled={!column} onclick={(event) => {
        try { board.moveCards(ids, column, visible ? undefined : index, event) }
        finally { close() }
      }}>Move</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
