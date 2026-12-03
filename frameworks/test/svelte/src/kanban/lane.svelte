<script lang="ts">
  import {
    KanbanActions, KanbanAddTrigger, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody, KanbanColumnCount,
    KanbanColumnHandle, KanbanColumnHeader, KanbanColumnTitle, KanbanDropIndicator, KanbanEmpty, KanbanList,
    useKanban, useKanbanState, visibleKanbanCards,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { type Detail, smallKey, statusIcon } from "./fixture"
  import Icon from "./icon.svelte"
  import InlineEditor from "./inline-editor.svelte"
  import Ticket from "./ticket.svelte"

  let { id, counts, metadata, covers, details, openDetails, openMove }: {
    id: string
    counts: boolean
    metadata: boolean
    covers: boolean
    details: Record<string, Detail>
    openDetails: (id: string) => void
    openMove: (ids: string[]) => void
  } = $props()

  const board = useKanban()
  const model = useKanbanState()
  const value = $derived($model.value)
  const order = $derived(value.columnOrder)
  const column = $derived(value.columns[id])
  const visible = $derived(visibleKanbanCards($model, id))
  const visibleIds = $derived($model.windowing && $model.windows[id] ? $model.windows[id].items.map((item) => item.key) : visible)
  const folded = $derived($model.collapsed.includes(id))
  const writable = $derived(!$model.readOnly && !$model.disabled && $model.saveState.status !== "saving")
  const editingTitle = $derived($model.editor?.kind === "column" && $model.editor.columnId === id)
  const addingCard = $derived($model.editor?.kind === "card" && !$model.editor.cardId && $model.editor.columnId === id)
  const index = $derived(order.indexOf(id))
</script>

{#if column}
  <KanbanColumn value={id}>
    <KanbanColumnHeader value={id}>
      {#if writable && $model.allowColumnDrag && !folded}<KanbanColumnHandle value={id}><Icon name="GripVertical" /></KanbanColumnHandle>{/if}
      {#if !folded}<Icon name={statusIcon[id] ?? "Circle"} />{/if}
      <KanbanColumnTitle value={id}>{column.title}</KanbanColumnTitle>
      {#if counts}<KanbanColumnCount value={id} />{/if}
      <KanbanActions class="ms-auto flex shrink-0 items-center">
        <KanbanCollapseTrigger value={id}><Icon name={folded ? "PanelRightOpen" : "PanelRightClose"} /></KanbanCollapseTrigger>
        {#if writable && !folded}
          <Menu>
            <MenuTrigger aria-label={`Actions for ${column.title}`} class={smallKey}><Icon name="Ellipsis" /></MenuTrigger>
            <MenuContent class="min-w-36" align="end">
              <MenuItem value="rename" onSelect={() => board.edit("column", id)}>Rename column</MenuItem>
              <MenuItem value="collapse" onSelect={(event) => { board.setCollapsed(id, !folded, event) }}>{folded ? "Expand column" : "Collapse column"}</MenuItem>
              <MenuItem value="earlier" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, index - 1, event) }}>Move earlier</MenuItem>
              <MenuItem value="later" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, index + 1, event) }}>Move later</MenuItem>
              <MenuItem value="first" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, 0, event) }}>Move first</MenuItem>
              <MenuItem value="last" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, order.length - 1, event) }}>Move last</MenuItem>
              <MenuItem value="remove" destructive disabled={value.cardOrder[id].length !== 0} onSelect={(event) => { board.requestRemoveColumn(id, event) }}>Remove column</MenuItem>
            </MenuContent>
          </Menu>
        {/if}
      </KanbanActions>
    </KanbanColumnHeader>
    {#if editingTitle}<InlineEditor />{/if}
    <KanbanColumnBody value={id} class={!$model.windowing ? "max-h-[29rem]" : undefined}>
      {#if !folded}
        <KanbanList value={id}>
          {#each visibleIds as cardId (cardId)}
            {#if value.cards[cardId]}<Ticket id={cardId} column={id} {metadata} {covers} detail={details[cardId]} {openDetails} {openMove} />{/if}
          {/each}
        </KanbanList>
        {#if !visible.length}
          <KanbanEmpty><Icon name={statusIcon[id] ?? "Circle"} />{$model.visibleCardIds ? "No matching cards" : id === "shipped" ? "No cards shipped yet" : "No cards yet"}</KanbanEmpty>
        {/if}
        {#if addingCard}
          <InlineEditor />
        {:else if writable}
          <KanbanAddTrigger kind="card" value={id}><Icon name="Plus" />Add card</KanbanAddTrigger>
        {/if}
      {/if}
    </KanbanColumnBody>
    <KanbanDropIndicator value={id} />
  </KanbanColumn>
{/if}
