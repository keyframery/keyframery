<script lang="ts">
  import { onDestroy, untrack } from "svelte"
  import { Kanban, type KanbanChangeDetails, type KanbanOptions, type KanbanValue, type SaveState, useKanban } from "$lib/components/keyframery/kanban"
  import { type Fixture, fulfilmentValue, largeValue, metadataById, releaseValue } from "./fixture"
  import BoardRecipe from "./board-recipe.svelte"

  let {
    fixture = "release", density = fixture === "triage" ? "compact" : "comfortable", counts = true, metadata = true,
    covers = fixture === "details", progressLimit = 3, wipMode = "hard", selectable = true,
    allowCardDrag = true, allowColumnDrag = true, readOnly = false, style,
  }: {
    fixture?: Fixture
    density?: KanbanOptions["density"]
    counts?: boolean
    metadata?: boolean
    covers?: boolean
    progressLimit?: number
    wipMode?: KanbanOptions["wipMode"]
    selectable?: boolean
    allowCardDrag?: boolean
    allowColumnDrag?: boolean
    readOnly?: boolean
    style?: string
  } = $props()

  const triageLayout = "[&_[data-slot=kanban-column]:not([data-collapsed])]:rounded-none [&_[data-slot=kanban-column]:not([data-collapsed])]:border-s [&_[data-slot=kanban-column]:not([data-collapsed])]:border-border [&_[data-slot=kanban-column]:not([data-collapsed])]:shadow-none! [&_[data-slot=kanban-card]]:rounded-none [&_[data-slot=kanban-card]]:border-b [&_[data-slot=kanban-card]]:border-border [&_[data-slot=kanban-card]]:shadow-none! [&_[data-slot=kanban-list]]:gap-0!"
  const triageWidth = "max(15rem, calc((100cqi - 4rem - 3 * var(--kanban-gap, .875rem) - 2px) / 3))"
  const windows = { estimatedCardHeight: 86, overscan: 4 }
  const initialSelection = ["CHK-171", "CHK-176"]
  const initialCollapse = ["shipped"]
  let data = $state.raw<KanbanValue>(untrack(() => fixture === "large" ? largeValue() : fixture === "fulfilment" ? fulfilmentValue : releaseValue))
  let filter = $state("")
  let saveState = $state.raw<SaveState>({ status: "idle" })
  let revision = $state(0)
  let changes = $state.raw<KanbanChangeDetails[]>([])
  let settle: ReturnType<typeof setTimeout> | undefined
  let pending: { id: string; revision: number } | undefined
  let retry: KanbanChangeDetails["command"] | undefined
  const test = import.meta.env.DEV

  const value = $derived(data.columns.progress && data.columns.progress.wipLimit !== progressLimit
    ? { ...data, columns: { ...data.columns, progress: { ...data.columns.progress, wipLimit: progressLimit } } }
    : data)
  const boardStyle = $derived(fixture === "triage" ? `--kanban-column-width:${triageWidth};${style ?? ""}` : style)
  const visible = $derived(filter ? Object.keys(value.cards).filter((id) => metadataById[id]?.label === filter) : undefined)
  const label = $derived(fixture === "triage" ? "Checkout triage" : fixture === "large" ? "Shipment checks" : fixture === "fulfilment" ? "Order fulfilment" : "Checkout release")

  function onValueChange(next: KanbanValue, details: KanbanChangeDetails) {
    if (test && fixture !== "large") changes = [...changes, details]
    if (fixture === "save" && pending) {
      details.cancel()
      return
    }
    const confirmed = value
    data = next
    if (fixture !== "save") return

    const operation = { id: details.operationId, revision }
    const command = details.command
    pending = operation
    saveState = { status: "saving", operationId: operation.id }
    settle = setTimeout(() => {
      if (pending !== operation || revision !== operation.revision) return
      pending = undefined
      revision++
      if (operation.revision === 0 && command.type === "move-cards") {
        retry = command
        data = confirmed
        saveState = {
          status: "rejected", operationId: operation.id,
          message: "Couldn’t save the move. Another teammate changed the board. The cards are back in their previous column.",
        }
      } else {
        retry = undefined
        saveState = { status: "saved", operationId: operation.id }
      }
    }, 420)
  }

  function onRetry(board: ReturnType<typeof useKanban>, event: Event) {
    if (retry?.type === "move-cards") board.moveCards(retry.move.cardIds, retry.move.to.columnId, retry.move.to.index, event)
  }

  onDestroy(() => clearTimeout(settle))
</script>

<div class="relative w-full min-w-0 max-w-[1220px]">
  <Kanban
    {label} {value} {onValueChange} {readOnly} {density} {allowCardDrag} {allowColumnDrag} {selectable} {wipMode} {saveState} style={boardStyle}
    class={fixture === "triage" ? triageLayout : undefined}
    defaultSelected={fixture === "triage" ? initialSelection : undefined}
    defaultCollapsed={fixture === "triage" ? initialCollapse : undefined}
    windowing={fixture === "large" ? windows : false}
    visibleCardIds={visible}
    revision={fixture === "save" ? revision : undefined}
  >
    <BoardRecipe {label} {fixture} {counts} {metadata} {covers} {filter} setFilter={(next) => { filter = next }} {onRetry} />
  </Kanban>
  {#if test && fixture !== "large"}
    <div hidden data-kanban-change={JSON.stringify(changes.map(({ reason, source, operationId, command }) => ({ reason, source, operationId, command })))} data-kanban-value={JSON.stringify(value)}></div>
  {/if}
</div>
