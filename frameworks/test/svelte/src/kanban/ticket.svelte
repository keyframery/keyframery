<script lang="ts">
  import { Avatar, AvatarFallback } from "$lib/components/keyframery/avatar"
  import { Badge } from "$lib/components/keyframery/badge"
  import {
    KanbanActions, KanbanCard, KanbanCardCover, KanbanCardHandle, KanbanCardMeta, KanbanCardSelect, KanbanCardTitle,
    useKanban, useKanbanState,
  } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { type Detail, metadataById, owners, row, smallKey } from "./fixture"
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
  const model = useKanbanState()
  const title = $derived($model.value.cards[id]?.title)
  const selected = $derived($model.selected.includes(id))
  const editing = $derived($model.editor?.cardId === id)
  const writable = $derived(!$model.readOnly && !$model.disabled && $model.saveState.status !== "saving")
  const meta = $derived(metadataById[id])
</script>

<KanbanCard value={id}>
  <div class={row}>
    {#if $model.selectable && !$model.disabled}<KanbanCardSelect value={id}><Icon name={selected ? "SquareCheck" : "Square"} /></KanbanCardSelect>{/if}
    <span class="text-[11px] font-medium tabular-nums text-muted-foreground">{id}</span>
    <KanbanActions class="ms-auto flex items-center">
      {#if $model.allowCardDrag && !$model.disabled}<KanbanCardHandle value={id}><Icon name="GripVertical" /></KanbanCardHandle>{/if}
      <Menu>
        <MenuTrigger aria-label={`Actions for ${id}`} disabled={$model.disabled} class={smallKey}><Icon name="Ellipsis" /></MenuTrigger>
        <MenuContent class="min-w-36" align="end">
          <MenuItem value="details" onSelect={() => openDetails(id)}>Open details</MenuItem>
          {#if writable}
            <MenuItem value="move" onSelect={() => openMove([id])}>Move card</MenuItem>
            <MenuItem value="edit" onSelect={() => board.edit("card", column, id)}>Edit title</MenuItem>
            <MenuItem value="remove" destructive onSelect={(event) => { board.requestRemoveCard(id, event) }}>Remove card</MenuItem>
          {/if}
        </MenuContent>
      </Menu>
    </KanbanActions>
  </div>
  {#if covers && id === "CHK-171"}<KanbanCardCover value={id}><ReleaseCover /></KanbanCardCover>{/if}
  {#if editing}
    <InlineEditor />
  {:else}
    <KanbanCardTitle value={id}>
      <button type="button" {title} data-kanban-detail={id} class="block w-full rounded-sm text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" onclick={() => openDetails(id)} disabled={$model.disabled}>{title}</button>
    </KanbanCardTitle>
  {/if}
  {#if metadata && meta}
    <KanbanCardMeta value={id} class="flex min-w-0 items-center justify-between gap-2">
      <Badge variant="secondary">{detail?.label || meta.label}</Badge>
      <span class="ms-auto flex items-center gap-2">
        {#if meta.date}<span class="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"><Icon name="CalendarDays" />{detail?.due || meta.date}</span>{/if}
        <Avatar size="sm" role="img" aria-label={owners[meta.owner]}><AvatarFallback>{meta.owner}</AvatarFallback></Avatar>
      </span>
    </KanbanCardMeta>
  {/if}
</KanbanCard>
