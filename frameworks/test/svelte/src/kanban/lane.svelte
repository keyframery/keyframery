<script lang="ts">
  import { cn } from "$lib/utils"
  import { Button } from "$lib/components/keyframery/button"
  import {
    KanbanActions, KanbanAddTrigger, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody, KanbanColumnCount,
    KanbanColumnHandle, KanbanColumnHeader, KanbanColumnReason, KanbanColumnTitle, KanbanDropIndicator, KanbanEmpty, KanbanList,
    useKanban, useKanbanState,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { ghost, sameFields, writable, type Detail } from "./fixture"
  import ColumnIcon from "./column-icon.svelte"
  import Icon from "./icon.svelte"
  import InlineEditor from "./inline-editor.svelte"
  import Ticket from "./ticket.svelte"

  let { id, counts, metadata, covers, details, openDetails, openMove, setLimit }: {
    id: string
    counts: boolean
    metadata: boolean
    covers: boolean
    details: Record<string, Detail>
    openDetails: (id: string) => void
    openMove: (ids: string[]) => void
    setLimit: (id: string) => void
  } = $props()

  const board = useKanban()
  const selection = useKanbanState(
    (state) => [state.value.columns[id], state.value.columnOrder, state.value.cardOrder[id], state.visibleCardIds,
      state.windowing ? state.windows[id] : undefined, state.editor?.columnId === id ? state.editor : null,
      state.collapsed.includes(id), writable(state), state.allowColumnDrag, state.disabled,
      Boolean(state.windowing), state.revision === undefined] as const, sameFields,
  )
  const [column, order, ids, visibleCardIds, windowed, editor, folded, editable, canDrag, disabled, large, keepComposer] = $derived($selection)
  const visible = $derived(visibleCardIds ? ids?.filter((cardId) => visibleCardIds.includes(cardId)) : ids)
  const addingCard = $derived(editor?.kind === "card" && !editor.cardId)
  const topComposer = $derived(addingCard && editor?.placement === "top")
  const index = $derived(order.indexOf(id))
</script>

{#if column && visible}
  <KanbanColumn value={id}>
    <KanbanColumnHeader value={id}>
      <span data-kanban-status-icon="true" data-shipped={id === "shipped" ? "" : undefined} data-kanban-header-extra="true">
        <ColumnIcon {id} />
      </span>
      <KanbanColumnTitle value={id}>{column.title}</KanbanColumnTitle>
      {#if counts}<KanbanColumnCount value={id} />{/if}
      <KanbanActions data-kanban-header-actions="true" class="ms-auto flex shrink-0 items-center">
        {#if folded}
          <KanbanCollapseTrigger value={id}><Icon name="PanelRightOpen" /></KanbanCollapseTrigger>
        {:else if !disabled}
          {#if editable && canDrag}<KanbanColumnHandle data-kanban-intent="true" value={id}><Icon name="GripVertical" /></KanbanColumnHandle>{/if}
          {#if editable}<KanbanAddTrigger data-kanban-intent="true" placement="top" kind="card" value={id}><Icon name="Plus" /></KanbanAddTrigger>{/if}
          <span data-kanban-intent="true">
            <Menu presentation="popover">
              <MenuTrigger aria-label={`Actions for ${column.title}`}>
                {#snippet render({ props, state, children })}<Button {...props} variant="ghost" size="icon-sm" class={cn(typeof props.class === "string" && props.class, ghost)}>{@render children?.(state)}</Button>{/snippet}
                <Icon name="Ellipsis" />
              </MenuTrigger>
              <MenuContent class="min-w-40" align="end">
                {#if editable}<MenuItem value="rename" onSelect={() => board.edit("column", id)}>Rename column</MenuItem>{/if}
                <MenuItem value="collapse" onSelect={(event) => { board.setCollapsed(id, !folded, event) }}>{folded ? "Expand column" : "Collapse column"}</MenuItem>
                {#if editable}
                  <MenuItem value="earlier" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, index - 1, event) }}>Move earlier</MenuItem>
                  <MenuItem value="later" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, index + 1, event) }}>Move later</MenuItem>
                  <MenuItem value="first" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, 0, event) }}>Move first</MenuItem>
                  <MenuItem value="last" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, order.length - 1, event) }}>Move last</MenuItem>
                  <MenuItem value="limit" onSelect={() => setLimit(id)}>Set limit</MenuItem>
                  <MenuItem value="remove" destructive disabled={ids?.length !== 0} onSelect={() => { board.requestRemoveColumn(id) }}>Remove column</MenuItem>
                {/if}
              </MenuContent>
            </Menu>
          </span>
        {/if}
      </KanbanActions>
    </KanbanColumnHeader>
    <KanbanColumnReason value={id} />
    {#if editor?.kind === "column"}<InlineEditor />{/if}
    <KanbanColumnBody value={id} class={!large ? "max-h-[var(--kanban-demo-list-height,33rem)]" : undefined}>
      {#if !folded}
        {#if topComposer}<InlineEditor repeat={keepComposer} />{/if}
        <KanbanList value={id}>
          {#each (windowed ? windowed.items.map((item) => item.key) : visible) as cardId (cardId)}
            <Ticket id={cardId} column={id} {metadata} {covers} detail={details[cardId]} {openDetails} {openMove} />
          {/each}
        </KanbanList>
        {#if !visible.length && !addingCard}
          <KanbanEmpty>{visibleCardIds ? "No matching cards" : id === "shipped" ? "Nothing shipped yet" : "No cards yet"}</KanbanEmpty>
        {/if}
        {#if addingCard && !topComposer}<InlineEditor repeat={keepComposer} />{/if}
        {#if !addingCard && editable}<KanbanAddTrigger data-kanban-foot-add="true" kind="card" value={id}><Icon name="Plus" />Add card</KanbanAddTrigger>{/if}
      {/if}
    </KanbanColumnBody>
    <KanbanDropIndicator value={id} />
  </KanbanColumn>
{/if}
