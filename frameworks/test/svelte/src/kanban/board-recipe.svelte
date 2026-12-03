<script lang="ts">
  import { onMount } from "svelte"
  import { createAgent } from "@ui-sdk/svelte/agent"
  import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"
  import {
    KanbanAddTrigger, KanbanBulkActions, KanbanColumnPicker, KanbanEmpty, KanbanStatus, KanbanViewport, useKanban, useKanbanState,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Toolbar, ToolbarButton } from "$lib/components/keyframery/toolbar"
  import { type Fixture, type Detail, emptyDetail, row, smallKey } from "./fixture"
  import Choice from "./choice.svelte"
  import DetailsDialog from "./details-dialog.svelte"
  import Icon from "./icon.svelte"
  import InlineEditor from "./inline-editor.svelte"
  import Lane from "./lane.svelte"
  import MoveDialog from "./move-dialog.svelte"

  let { fixture, label, counts, metadata, covers, filter, setFilter, onRetry }: {
    fixture: Fixture
    label: string
    counts: boolean
    metadata: boolean
    covers: boolean
    filter: string
    setFilter: (filter: string) => void
    onRetry: (board: ReturnType<typeof useKanban>, event: Event) => void
  } = $props()

  const model = useKanbanState()
  const board = useKanban()
  let move = $state.raw<string[] | null>(null)
  let detailId = $state<string | null>(null)
  let details = $state.raw<Record<string, Detail>>({})
  let agent: ReturnType<typeof createAgent> | undefined
  let agentMessage = $state("")
  const value = $derived($model.value)
  const count = $derived(Object.keys(value.cards).length)
  const active = $derived(Math.max(0, value.columnOrder.indexOf($model.activeColumn)))
  const order = $derived(value.columnOrder)
  const writable = $derived(!$model.readOnly && !$model.disabled && $model.saveState.status !== "saving")
  const removal = $derived($model.removal)
  const removalKind = $derived(removal?.kind ?? "card")
  const removalId = $derived(removal?.id ?? "")
  const removalTitle = $derived((removalKind === "card" ? value.cards[removalId]?.title : value.columns[removalId]?.title) ?? removalId)
  const statusText = $derived($model.saveState.status === "saving" ? "Saving…" : $model.saveState.status === "saved" ? "Saved" : $model.saveState.status === "rejected" ? $model.saveState.message : $model.message)
  const filters = ["", "Payments", "Delivery", "Receipts"]

  onMount(() => {
    agent = createAgent()
    if (!import.meta.env.DEV) return
    const target = window as Window & { kfKanban?: object }
    target.kfKanban = {
      agent,
      approvedAgent: createAgent({ allow: () => true }),
      deniedAgent: createAgent({ allow: (step) => !step.confirm }),
    }
    return () => { delete target.kfKanban }
  })

  async function run(action: string, args: unknown[]) {
    const result = await agent?.act({ steps: [{ ref: "Order fulfilment", action, args }] })
    agentMessage = result?.error?.message ?? ""
  }

  function goToCard(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const id = new FormData(event.currentTarget).get("card")
    if (typeof id === "string") board.focusCard(id.trim())
  }
</script>

<header class="flex flex-wrap items-center justify-between gap-3 pb-2">
  <div class="min-w-0">
    <h2 class="text-xl font-semibold tracking-tight @min-[620px]:text-2xl">{label}</h2>
    <p class="text-xs text-muted-foreground">{fixture === "large" ? "5,000 shipment checks" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12"}</p>
  </div>
  <div class={row}>
    {#if fixture !== "large" && fixture !== "fulfilment"}
      <Menu>
        <MenuTrigger aria-label="Filter"><Icon name="ListFilter" /><span class="hidden @min-[400px]:inline">{filter || "Filter"}</span></MenuTrigger>
        <MenuContent align="end">
          {#each filters as tag (tag)}<MenuItem value={tag || "all"} onSelect={() => setFilter(tag)}>{tag || "All cards"}</MenuItem>{/each}
        </MenuContent>
      </Menu>
    {/if}
    {#if writable && order[active]}<Button variant="primary" size="sm" onclick={() => board.edit("card", order[active])}><Icon name="Plus" />New card</Button>{/if}
  </div>
</header>
{#if $model.visibleCardIds}
  <div class="flex items-center gap-2 text-xs text-muted-foreground">{$model.visibleCardIds.length} of {count} cards<Button variant="ghost" size="sm" onclick={() => setFilter("")}>Clear filters to reorder</Button></div>
{/if}
{#if fixture === "large"}
  <form class={row} onsubmit={goToCard}>
    <Input name="card" aria-label="Card ID" placeholder="ORD-1042" class="w-36" />
    <Button type="submit" size="sm">Go to card</Button>
  </form>
{/if}
{#if fixture === "fulfilment"}
  <div class="flex flex-wrap items-center gap-2">
    <Button size="sm" disabled={!value.cards["ORD-1042"] || value.cardOrder.shipped?.includes("ORD-1042")} onclick={() => { void run("moveCard", ["ORD-1042", "shipped"]) }}>Ship ORD-1042</Button>
    <Button size="sm" disabled={!value.columns.packing} onclick={() => { void run("addCard", ["packing", "Replace torn carton"]) }}>Add packing task</Button>
    <Button size="sm" disabled={!value.cards["ORD-1042"]} onclick={() => { void run("requestRemoveCard", ["ORD-1042"]) }}>Request removal</Button>
    {#if agentMessage}<p role="status" class="w-full text-xs text-destructive">{agentMessage}</p>{/if}
  </div>
{/if}
{#if order.length}
  <KanbanColumnPicker aria-label="Board columns">
    <Choice name="Column" value={order[active]} items={order.map((id) => value.columns[id])} onChange={(id) => board.showColumn(id)} />
    <span dir="ltr" class="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{active + 1} / {order.length}</span>
    <Button variant="ghost" class={smallKey} aria-label="Previous column" disabled={active === 0} onclick={() => board.showColumn(order[active - 1])}><span class="rtl:rotate-180"><Icon name="ArrowLeft" /></span></Button>
    <Button variant="ghost" class={smallKey} aria-label="Next column" disabled={active === order.length - 1} onclick={() => board.showColumn(order[active + 1])}><span class="rtl:rotate-180"><Icon name="ArrowRight" /></span></Button>
  </KanbanColumnPicker>
{/if}
{#if $model.selected.some((id) => value.cards[id])}
  <KanbanBulkActions>
    <Toolbar class="w-full shadow-none" aria-label="Selection actions">
      <span class="me-auto px-2 text-sm font-medium">{$model.selected.length} selected</span>
      <ToolbarButton disabled={!writable} onclick={() => { move = $model.selected }}>Move to</ToolbarButton>
      <ToolbarButton aria-label="Clear selection" onclick={(event) => board.clearSelection(event)}><Icon name="X" /></ToolbarButton>
    </Toolbar>
  </KanbanBulkActions>
{/if}
<KanbanViewport>
  {#each ($model.columnOrder.length ? $model.columnOrder : order) as id (id)}
    <Lane {id} {counts} {metadata} {covers} {details} openDetails={(id) => { detailId = id }} openMove={(ids) => { move = ids }} />
  {/each}
  {#if !order.length}<KanbanEmpty>No columns yet</KanbanEmpty>{/if}
</KanbanViewport>
<footer class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
  <span>{count} {count === 1 ? "card" : "cards"} across {order.length} {order.length === 1 ? "column" : "columns"}</span>
  {#if writable}<KanbanAddTrigger kind="column"><Icon name="Plus" />Add column</KanbanAddTrigger>{/if}
</footer>
{#if $model.editor?.kind === "column" && !$model.editor.columnId}<InlineEditor />{/if}
<KanbanStatus>{statusText}{#if $model.saveState.status === "rejected"}<Button size="sm" variant="ghost" onclick={(event) => onRetry(board, event)}>Retry</Button>{/if}</KanbanStatus>
{#if move}<MoveDialog ids={move} close={() => { move = null }} />{/if}
{#if detailId && value.cards[detailId]}
  {#key detailId}
    <DetailsDialog id={detailId} detail={details[detailId] ?? emptyDetail} onChange={(detail) => {
      if (detailId) details = { ...details, [detailId]: detail }
    }} close={() => { detailId = null }} />
  {/key}
{/if}
<AlertDialog open={Boolean(removal)} onOpenChange={(open) => { if (!open) board.closeRemoval() }}>
  <AlertDialogContent>
    <AlertDialogTitle>Remove {removalKind === "card" ? removalId : removalTitle}?</AlertDialogTitle>
    <AlertDialogDescription>{removalTitle} will be removed from this board.</AlertDialogDescription>
    <AlertDialogFooter>
      <AlertDialogClose>Cancel</AlertDialogClose>
      <Button variant="destructive" aria-label={`Confirm remove ${removalId}`} data-agent-confirm={`Removes ${removalId} from the board`} onclick={(event) => board.confirmRemoval(event)}>Remove {removalKind}</Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
