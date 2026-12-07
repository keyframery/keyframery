<script lang="ts">
  import { Roll } from "$lib/components/keyframery/badge"
  import {
    Kanban, KanbanColumn, KanbanColumnBody, KanbanColumnCount, KanbanColumnHeader, KanbanColumnTitle, KanbanDropIndicator,
    KanbanEmpty, KanbanList, KanbanViewport, type KanbanChangeDetails, type KanbanValue,
  } from "$lib/components/keyframery/kanban"

  import type { Board } from "./data"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import { can, useStore } from "./store.svelte"
  import TaskCard from "./tasks-card.svelte"
  import BoardColumnSelector from "./tasks-column-selector.svelte"
  import { useStageTitle, useTaskText } from "./tasks-strings"

  let { board, origin }: { board: Board; origin: string } = $props()
  const store = useStore()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const language = useLanguage()
  const columnCount = (text: string) => text.replace(/\d+/g, (value) => count(Number(value), language()))
  let writable = $derived(can(store.state, "tasks:write"))
  let items = $derived(store.state.tasks.filter((task) => task.boardId === board.id).sort((a, b) => a.position - b.position))
  let byId = $derived(new Map(items.map((task) => [task.id, task])))
  let value: KanbanValue = $derived({
    columnOrder: board.columns.map((column) => column.id),
    columns: Object.fromEntries(board.columns.map((column) => [column.id, column])),
    cards: Object.fromEntries(items.map((task) => [task.id, { id: task.id, title: task.title }])),
    cardOrder: Object.fromEntries(board.columns.map((column) => [column.id, items.filter((task) => task.status === column.id).map((task) => task.id)])),
  })

  function move(next: KanbanValue, { command }: KanbanChangeDetails) {
    if (command.type !== "move-cards" || command.move.cardIds.length !== 1) return
    const [id] = command.move.cardIds
    const column = board.columns.find((candidate) => candidate.id === command.move.to.columnId)
    if (!column) return
    const ordered = next.cardOrder[column.id]
    const index = ordered.indexOf(id)
    if (index < 0) return
    const before = byId.get(ordered[index - 1])?.position
    const after = byId.get(ordered[index + 1])?.position
    const position = before === undefined ? (after ?? 100) - 100 : after === undefined ? before + 100 : (before + after) / 2
    store.actions.moveTask(id, column.id, position)
  }
</script>

<Kanban label={board.title} {value} onValueChange={move}
  instructions={taskText("Use the task grip to move a card. Press Space to pick up a card, use the arrow keys to move it, and press Space to drop.")}
  readOnly={!writable} allowCardDrag={writable} allowColumnDrag={false} selectable={false}
  density={store.state.appearance.density === "compact" ? "compact" : "comfortable"}
  class="min-w-0 [--kanban-column-width:max(12.25rem,calc((100%_-_3rem)/5))] [--kanban-list-height:min(60dvh,36rem)] [--kanban-card-padding:0.625rem]">
  <BoardColumnSelector {board} />
  <KanbanViewport>
    {#each board.columns as column (column.id)}
      <KanbanColumn value={column.id} class="border border-border/65">
        {@const title = stage(column.title)}
        {@const cards = taskText(value.cardOrder[column.id].length === 1 ? "{count} card" : "{count} cards", { count: count(value.cardOrder[column.id].length, language()) })}
        {@const limit = value.columns[column.id]?.wipLimit}
        <KanbanColumnHeader value={column.id}>
          <span aria-hidden="true" data-kanban-status-icon="" class="size-2 shrink-0 rounded-full" style:background-color={column.color}></span>
          <KanbanColumnTitle value={column.id}>
            {#snippet render({ props })}<h2 {...props}>{stage(column.title)}</h2>{/snippet}
          </KanbanColumnTitle>
          <KanbanColumnCount value={column.id} aria-label={limit === undefined ? cards : taskText("{cards}, limit {limit}", { cards, limit: count(limit, language()) })} class="ms-auto rounded-full bg-background px-1.5">
            {#snippet children(state)}
              {@const text = columnCount(state.text)}
              <span class="sr-only">{text}</span><Roll {text} class="[mask-image:none]" />
            {/snippet}
          </KanbanColumnCount>
        </KanbanColumnHeader>
        <KanbanColumnBody value={column.id}>
          <KanbanList value={column.id} aria-label={taskText("Cards in {stage}", { stage: title })}>
            {#each value.cardOrder[column.id] as id (id)}
              {@const task = byId.get(id)}
              {#if task}<TaskCard {task} {writable} {origin} />{/if}
            {/each}
          </KanbanList>
          {#if !value.cardOrder[column.id].length}<KanbanEmpty class="py-3">{taskText("No tasks in this stage")}</KanbanEmpty>{/if}
        </KanbanColumnBody>
        <KanbanDropIndicator value={column.id} />
      </KanbanColumn>
    {/each}
  </KanbanViewport>
</Kanban>
