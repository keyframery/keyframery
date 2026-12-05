<script setup lang="ts">
import { computed } from "vue"
import { CalendarDays, Ellipsis, GripVertical, Square, SquareCheck } from "@lucide/vue"

import { Avatar, AvatarFallback } from "@/components/keyframery/avatar"
import { Button } from "@/components/keyframery/button"
import { KanbanActions, KanbanCard, KanbanCardCover, KanbanCardHandle, KanbanCardMeta, KanbanCardSelect, KanbanCardTitle, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { assigneeHue, checkoutToday, ghost, metadata as metadataById, owners, sameFields, shortDate, writable, type Detail } from "./fixtures"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import ReleaseCover from "./ReleaseCover.vue"

const props = defineProps<{ id: string; column: string; metadata: boolean; covers: boolean; detail?: Detail }>()
const emit = defineEmits<{ details: [cardId: string]; move: [cardIds: string[]] }>()
const api = useKanban()
const state = useKanbanState(s => ({
  title: s.value.cards[props.id]?.title,
  selected: s.selected.includes(props.id),
  editing: s.editor?.cardId === props.id,
  editable: writable(s),
  selectable: s.selectable,
  canDrag: s.allowCardDrag,
  disabled: s.disabled,
}), sameFields)
const meta = computed(() => metadataById[props.id])
const label = computed(() => props.detail?.label ?? meta.value?.label)
const due = computed(() => props.detail?.due ?? meta.value?.date)
const owner = computed(() => meta.value && owners[meta.value.owner])

function open(event: MouseEvent) {
  if (!state.value.disabled && !state.value.editing &&
    !(event.target as Element).closest("button,a,input,textarea,[role=menuitem],[data-kanban-no-drag]")) emit("details", props.id)
}
</script>

<template>
  <KanbanCard v-if="state.title !== undefined" :value="id" data-kanban-ticket="true" @click="open">
    <KanbanCardSelect v-if="state.selectable && !state.disabled" data-kanban-chrome="true" :value="id">
      <Icon :glyph="state.selected ? SquareCheck : Square" />
    </KanbanCardSelect>
    <span data-kanban-id="true">{{ id }}</span>
    <KanbanActions data-kanban-chrome="true" data-kanban-card-actions="true" class="flex items-center">
      <KanbanCardHandle v-if="state.canDrag && !state.disabled" :value="id"><Icon :glyph="GripVertical" /></KanbanCardHandle>
      <Menu>
        <MenuTrigger :aria-label="`Actions for ${id}`" :disabled="state.disabled">
          <template #render="{ props: trigger }">
            <Button v-bind="trigger" variant="ghost" size="icon-sm" :class="ghost"><Icon :glyph="Ellipsis" /></Button>
          </template>
        </MenuTrigger>
        <MenuContent class="min-w-36" align="end">
          <MenuItem value="details" @select="emit('details', id)">Open details</MenuItem>
          <MenuItem v-if="state.selectable" value="select" @select="(event: Event) => api.selectCard(id, event)">{{ state.selected ? "Deselect" : "Select" }}</MenuItem>
          <template v-if="state.editable">
            <MenuItem value="move" @select="emit('move', [id])">Move to…</MenuItem>
            <MenuItem value="edit" @select="api.edit('card', column, id)">Edit title</MenuItem>
            <MenuItem value="remove" destructive @select="api.requestRemoveCard(id)">Remove card</MenuItem>
          </template>
        </MenuContent>
      </Menu>
    </KanbanActions>
    <KanbanCardCover v-if="covers && id === 'CHK-171'" :value="id"><ReleaseCover /></KanbanCardCover>
    <InlineEditor v-if="state.editing" />
    <KanbanCardTitle v-else :value="id">
      <button type="button" :data-kanban-detail="id" :disabled="state.disabled" @click="emit('details', id)">{{ state.title }}</button>
    </KanbanCardTitle>
    <KanbanCardMeta v-if="metadata && (label || due || meta)" :value="id" class="flex min-w-0 items-center gap-2">
      <span v-if="label" data-kanban-card-label="true" class="flex min-w-0 items-center gap-1.5" :aria-label="label">
        <span :data-kanban-label-dot="label.toLowerCase()" aria-hidden="true" /><span class="truncate">{{ label }}</span>
      </span>
      <span v-if="due" data-kanban-due="true" :data-overdue="due < checkoutToday ? '' : undefined" class="flex items-center gap-1 whitespace-nowrap">
        <Icon :glyph="CalendarDays" />{{ shortDate.format(new Date(due)) }}
      </span>
      <Avatar v-if="owner" data-kanban-assignee="true" size="sm" role="img" :aria-label="owner" :style="{ '--kanban-avatar-hue': assigneeHue(owner) }">
        <AvatarFallback>{{ meta?.owner }}</AvatarFallback>
      </Avatar>
    </KanbanCardMeta>
  </KanbanCard>
</template>
