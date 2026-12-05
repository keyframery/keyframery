<script lang="ts">
  import { cn } from "$lib/utils"
  import { Avatar, AvatarFallback } from "$lib/components/keyframery/avatar"
  import { Button } from "$lib/components/keyframery/button"
  import {
    KanbanActions, KanbanCard, KanbanCardCover, KanbanCardHandle, KanbanCardMeta, KanbanCardSelect, KanbanCardTitle,
    useKanban, useKanbanState,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { assigneeHue, checkoutToday, ghost, metadataById, owners, sameFields, shortDate, writable, type Detail } from "./fixture"
  import Icon from "./icon.svelte"
  import InlineEditor from "./inline-editor.svelte"
  import ReleaseCover from "./release-cover.svelte"

  let { id, column, metadata, covers, detail, openDetails, openMove }: {
    id: string
    column: string
    metadata: boolean
    covers: boolean
    detail?: Detail
    openDetails: (id: string) => void
    openMove: (ids: string[]) => void
  } = $props()

  const board = useKanban()
  const card = useKanbanState(
    (state) => [state.value.cards[id]?.title, state.selected.includes(id), state.editor?.cardId === id,
      writable(state), state.selectable, state.allowCardDrag, state.disabled] as const, sameFields,
  )
  const [title, selected, editing, editable, selectable, canDrag, disabled] = $derived($card)
  const meta = $derived(metadataById[id])
  const label = $derived(detail?.label ?? meta?.label)
  const due = $derived(detail?.due ?? meta?.date)
  const owner = $derived(meta && owners[meta.owner])
</script>

{#if title !== undefined}
  <KanbanCard value={id} data-kanban-ticket="true" onclick={(event) => {
    const target = event.target
    if (!disabled && !editing && target instanceof Element && !target.closest("button,a,input,textarea,[role=menuitem],[data-kanban-no-drag]")) openDetails(id)
  }}>
    {#if selectable && !disabled}
      <KanbanCardSelect value={id} data-kanban-chrome="true"><Icon name={selected ? "SquareCheck" : "Square"} /></KanbanCardSelect>
    {/if}
    <span data-kanban-id="true">{id}</span>
    <KanbanActions data-kanban-chrome="true" data-kanban-card-actions="true" class="flex items-center">
      {#if canDrag && !disabled}<KanbanCardHandle value={id}><Icon name="GripVertical" /></KanbanCardHandle>{/if}
      <Menu>
        <MenuTrigger aria-label={`Actions for ${id}`} {disabled}>
          {#snippet render({ props, state, children })}<Button {...props} variant="ghost" size="icon-sm" class={cn(typeof props.class === "string" && props.class, ghost)}>{@render children?.(state)}</Button>{/snippet}
          <Icon name="Ellipsis" />
        </MenuTrigger>
        <MenuContent class="min-w-36" align="end">
          <MenuItem value="details" onSelect={() => openDetails(id)}>Open details</MenuItem>
          {#if selectable}<MenuItem value="select" onSelect={(event) => board.selectCard(id, event)}>{selected ? "Deselect" : "Select"}</MenuItem>{/if}
          {#if editable}
            <MenuItem value="move" onSelect={() => openMove([id])}>Move to…</MenuItem>
            <MenuItem value="edit" onSelect={() => board.edit("card", column, id)}>Edit title</MenuItem>
            <MenuItem value="remove" destructive onSelect={() => { board.requestRemoveCard(id) }}>Remove card</MenuItem>
          {/if}
        </MenuContent>
      </Menu>
    </KanbanActions>
    {#if covers && id === "CHK-171"}<KanbanCardCover value={id}><ReleaseCover /></KanbanCardCover>{/if}
    {#if editing}
      <InlineEditor />
    {:else}
      <KanbanCardTitle value={id}>
        <button type="button" data-kanban-detail={id} {disabled} onclick={() => openDetails(id)}>{title}</button>
      </KanbanCardTitle>
    {/if}
    {#if metadata && (label || due || meta)}
      <KanbanCardMeta value={id} class="flex min-w-0 items-center gap-2">
        {#if label}
          <span data-kanban-card-label="true" class="flex min-w-0 items-center gap-1.5" aria-label={label}><span data-kanban-label-dot={label.toLowerCase()} aria-hidden="true"></span><span class="truncate">{label}</span></span>
        {/if}
        {#if due}
          <span data-kanban-due="true" data-overdue={due < checkoutToday ? "" : undefined} class="flex items-center gap-1 whitespace-nowrap"><Icon name="CalendarDays" />{shortDate.format(new Date(due))}</span>
        {/if}
        {#if owner}
          <Avatar data-kanban-assignee="true" size="sm" role="img" aria-label={owner} style={`--kanban-avatar-hue:${assigneeHue(owner)}`}><AvatarFallback>{meta.owner}</AvatarFallback></Avatar>
        {/if}
      </KanbanCardMeta>
    {/if}
  </KanbanCard>
{/if}
