<script lang="ts">
  import { cn } from "$lib/utils"
  import { onMount } from "svelte"
  import { createAgent } from "@ui-sdk/svelte/agent"
  import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { InputGroup, InputGroupAddon, InputGroupInput } from "$lib/components/keyframery/input-group"
  import {
    KanbanAddTrigger, KanbanBulkActions, KanbanEmpty, KanbanStatus, KanbanViewport, useKanban, useKanbanState,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Toolbar, ToolbarButton } from "$lib/components/keyframery/toolbar"
  import { destinationOptions, detailFor, headerGhost, row, sameFields, writable, type Fixture, type Detail } from "./fixture"
  import ColumnPicker from "./column-picker.svelte"
  import DetailsDialog from "./details-dialog.svelte"
  import Icon from "./icon.svelte"
  import InlineEditor from "./inline-editor.svelte"
  import Lane from "./lane.svelte"
  import LimitDialog from "./limit-dialog.svelte"
  import MoveDialog from "./move-dialog.svelte"

  let { fixture, label, counts, metadata, covers, filter, setFilter, onRetry, replay }: {
    fixture: Fixture
    label: string
    counts: boolean
    metadata: boolean
    covers: boolean
    filter: string
    setFilter: (filter: string) => void
    replay?: () => void
    onRetry: (board: ReturnType<typeof useKanban>, event: Event) => void
  } = $props()

  const model = useKanbanState((state) => [state.value, state.selected, state.visibleCardIds, state.activeColumn, state.editor,
    state.saveState, writable(state), state.columnOrder, state.wipMode, state.collapsed, state.removal] as const, sameFields)
  const [value, selected, visibleCardIds, activeColumn, editor, saveState, editable, columnOrder, wipMode, collapsed, removal] = $derived($model)
  const board = useKanban()
  let move = $state.raw<string[] | null>(null)
  let limitId = $state<string | null>(null)
  let detailId = $state<string | null>(null)
  let details = $state.raw<Record<string, Detail>>({})
  let agent: ReturnType<typeof createAgent> | undefined
  let agentMessage = $state("")
  const count = $derived(Object.keys(value.cards).length)
  const expandedColumn = $derived(value.columnOrder.includes(activeColumn) ? activeColumn : value.columnOrder[0])
  let renderedRemoval = $state.raw<typeof removal>(null)
  // Let the current dialog finish closing. A repeat request gets its own SDK
  // instance so a delayed close cannot clear the newer board request.
  $effect.pre(() => { if (removal) renderedRemoval = removal })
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

  /* Jumps to any of the 5,000 orders: the column scrolls it into view and focuses it, and the card
     flashes once so the eye lands on it. */
  let missing = $state("")
  function goToCard(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const form = event.currentTarget
    const raw = String(new FormData(form).get("card") ?? "").trim().toUpperCase()
    const id = /^\d+$/.test(raw) ? `ORD-${raw}` : raw
    if (!value.cards[id]) { missing = raw; return }
    missing = ""
    board.focusCard(id)
    const root = form.closest("[data-slot=kanban]")
    let tries = 0
    const flash = () => {
      const card = root?.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id="${id}"]`)
      if (!card) { if (++tries < 20) requestAnimationFrame(flash); return }
      card.removeAttribute("data-kanban-found")
      void card.offsetWidth
      card.setAttribute("data-kanban-found", "")
      card.addEventListener("animationend", () => card.removeAttribute("data-kanban-found"), { once: true })
    }
    requestAnimationFrame(flash)
  }
</script>

<header data-kanban-board-header="true" class="flex flex-wrap items-end justify-between gap-3 pb-1 @max-[420px]:pe-10">
  <div class="min-w-0">
    <p data-kanban-eyebrow="true">{fixture === "large" ? "Fulfilment queue · 5,000 orders" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12"}</p>
    <h2 class="font-semibold tracking-tight">{label}</h2>
  </div>
  <div class={row}>
    {#if replay}<Button data-kanban-replay="true" size="icon-sm" variant="ghost" class={headerGhost} aria-label="Replay" onclick={replay}><Icon name="Play" /></Button>{/if}
    {#if fixture !== "large" && fixture !== "fulfilment"}
      <Menu presentation="popover">
        <MenuTrigger aria-label={filter ? `Filter, ${filter} active` : "Filter"}>
          {#snippet render({ props, state, children })}<Button {...props} variant="ghost" size="sm" class={cn(typeof props.class === "string" && props.class, headerGhost, "@max-[399px]:px-1.75")}>{@render children?.(state)}</Button>{/snippet}
          <Icon name="ListFilter" /><span class="hidden @min-[400px]:inline">Filter</span>
          {#if filter}<span class="rounded-full bg-muted px-1.5 text-xs tabular-nums">1</span>{/if}
        </MenuTrigger>
        <MenuContent align="end">
          {#each filters as tag (tag)}<MenuItem value={tag || "all"} onSelect={() => setFilter(tag)}>{tag || "All cards"}</MenuItem>{/each}
        </MenuContent>
      </Menu>
    {/if}
    {#if fixture === "large"}
      <form data-kanban-find class="flex items-center gap-2" onsubmit={goToCard}>
        <InputGroup data-invalid={missing ? "" : undefined} class="w-44">
          <InputGroupAddon><Icon name="Search" /></InputGroupAddon>
          <InputGroupInput name="card" aria-label="Go to order" aria-invalid={missing ? true : undefined} placeholder="Go to ORD-1499"
            autocomplete="off" spellcheck={false} oninput={() => { if (missing) missing = "" }} />
        </InputGroup>
        <span role="status" class="sr-only">{missing ? `No order ${missing}` : ""}</span>
      </form>
    {/if}
    {#if editable}
      <Button variant="primary" size="sm" onclick={(event) => {
        if (!expandedColumn) { board.edit("column"); return }
        if (collapsed.includes(expandedColumn)) board.setCollapsed(expandedColumn, false, event)
        board.edit("card", expandedColumn, undefined, "top")
      }}><Icon name="Plus" />{expandedColumn ? "New card" : "New column"}</Button>
    {/if}
  </div>
</header>
{#if visibleCardIds}
  <div class="flex items-center gap-2 text-xs text-muted-foreground">{visibleCardIds.length} of {count} cards<Button variant="ghost" size="sm" onclick={() => setFilter("")}>Clear filters to reorder</Button></div>
{/if}
{#if fixture === "fulfilment"}
  <div class="flex flex-wrap items-center gap-2">
    <Button size="sm" disabled={!value.cards["ORD-1042"] || value.cardOrder.shipped?.includes("ORD-1042")} onclick={() => { void run("moveCard", ["ORD-1042", "shipped"]) }}>Ship ORD-1042</Button>
    <Button size="sm" disabled={!value.columns.packing} onclick={() => { void run("addCard", ["packing", "Replace torn carton"]) }}>Add packing task</Button>
    <Button size="sm" disabled={!value.cards["ORD-1042"]} onclick={() => { void run("requestRemoveCard", ["ORD-1042"]) }}>Request removal</Button>
    {#if agentMessage}<p role="status" class="w-full text-xs text-destructive">{agentMessage}</p>{/if}
  </div>
{/if}
<ColumnPicker {counts} />
<KanbanViewport>
  {#each (columnOrder.length ? columnOrder : value.columnOrder) as id (id)}
    {#if value.columns[id]}
      <Lane {id} {counts} {metadata} {covers} {details} openDetails={(id) => { detailId = id }} openMove={(ids) => { move = ids }} setLimit={(id) => { limitId = id }} />
    {/if}
  {/each}
  {#if !value.columnOrder.length}<KanbanEmpty>No columns yet</KanbanEmpty>{/if}
  {#if editable}
    {@const addingColumn = editor?.kind === "column" && !editor.columnId}
    <div data-kanban-add-column="true" data-editing={addingColumn ? "" : undefined}>
      {#if addingColumn}<InlineEditor />
      {:else}<KanbanAddTrigger kind="column"><Icon name="Plus" /><span data-kanban-new-column-label="true" aria-hidden="true">Add column</span></KanbanAddTrigger>{/if}
    </div>
  {/if}
</KanbanViewport>
{#if selected.length}
  <KanbanBulkActions>
    <Toolbar class="pointer-events-auto min-h-9 rounded-full px-1" aria-label="Selection actions">
      <span class="px-2 text-xs font-medium whitespace-nowrap">{selected.length} selected</span>
      <Menu>
        <MenuTrigger disabled={!editable}>
          {#snippet render({ props, state, children })}<ToolbarButton {...props} class={cn(typeof props.class === "string" && props.class, "rounded-full")}>{@render children?.(state)}</ToolbarButton>{/snippet}
          Move to <Icon name="ChevronDown" />
        </MenuTrigger>
        <MenuContent align="center" side="top" class="min-w-44">
          {#each destinationOptions(value, selected, wipMode) as option (option.id)}
            <MenuItem value={option.id} disabled={option.disabled || Boolean(visibleCardIds && selected.some((id) => value.cardOrder[option.id].includes(id)))}
              onSelect={(event) => { board.moveCards(selected, option.id, undefined, event) }}>{option.title}</MenuItem>
          {/each}
        </MenuContent>
      </Menu>
      <ToolbarButton class="rounded-full" aria-label="Clear selection" onclick={(event) => board.clearSelection(event)}><Icon name="X" /></ToolbarButton>
    </Toolbar>
  </KanbanBulkActions>
{/if}
{#if saveState.status !== "idle"}
  <KanbanStatus data-kanban-save="true">
    {saveState.status === "rejected" ? saveState.message : saveState.status === "saving" ? "Saving…" : "Saved"}
    {#if saveState.status === "rejected"}<Button size="sm" variant="ghost" onclick={(event) => onRetry(board, event)}>Retry</Button>{/if}
  </KanbanStatus>
{/if}
{#if limitId}{#key limitId}<LimitDialog id={limitId} close={() => { limitId = null }} />{/key}{/if}
{#if move}<MoveDialog ids={move} close={() => { move = null }} />{/if}
{#if detailId && value.cards[detailId]}
  {#key detailId}
    <DetailsDialog id={detailId} detail={details[detailId] ?? detailFor(detailId)} onChange={(detail) => {
      if (detailId) details = { ...details, [detailId]: detail }
    }} close={() => { detailId = null }} />
  {/key}
{/if}
{#if renderedRemoval}
  {#key renderedRemoval}
    {@const request = renderedRemoval}
    {@const { kind, id } = request}
    {@const title = (kind === "card" ? value.cards[id]?.title : value.columns[id]?.title) ?? id}
    <AlertDialog open={removal === request} onOpenChange={(open) => { if (!open && removal === request) board.closeRemoval() }}>
      <AlertDialogContent>
        <AlertDialogTitle>Remove {kind === "card" ? id : title}?</AlertDialogTitle>
        <AlertDialogDescription>{title} will be removed from this board.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <Button variant="destructive" aria-label={`Confirm remove ${id}`} data-agent-confirm={`Removes ${id} from the board`} onclick={(event) => board.confirmRemoval(event)}>Remove {kind}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  {/key}
{/if}
