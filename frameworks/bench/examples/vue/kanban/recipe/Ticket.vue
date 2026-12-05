<script setup lang="ts">
import { computed } from "vue"
import { CalendarDays, Ellipsis, GripVertical, Square, SquareCheck } from "@lucide/vue"

import { Avatar, AvatarFallback } from "@/components/keyframery/avatar"
import { Badge } from "@/components/keyframery/badge"
import { KanbanActions, KanbanCard, KanbanCardCover, KanbanCardHandle, KanbanCardMeta, KanbanCardSelect, KanbanCardTitle, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { type Detail, metadata, owners, row, smallKey } from "./fixtures"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import ReleaseCover from "./ReleaseCover.vue"

const props = defineProps<{ id: string; column: string; covers: boolean; detail?: Detail }>()
const emit = defineEmits<{ details: [cardId: string]; move: [cardIds: string[]] }>()
const api = useKanban()
const state = useKanbanState()
const title = computed(() => state.value.value.cards[props.id]?.title)
const selected = computed(() => state.value.selected.includes(props.id))
const editing = computed(() => state.value.editor?.cardId === props.id)
const writable = computed(() => !state.value.readOnly && !state.value.disabled && state.value.saveState.status !== "saving")
const meta = computed(() => metadata[props.id])
</script>

<template>
  <KanbanCard :value="id">
    <div :class="row">
      <KanbanCardSelect v-if="state.selectable && !state.disabled" :value="id"><Icon :glyph="selected ? SquareCheck : Square" /></KanbanCardSelect>
      <span class="text-[11px] font-medium tabular-nums text-muted-foreground">{{ id }}</span>
      <KanbanActions class="ms-auto flex items-center">
        <KanbanCardHandle v-if="state.allowCardDrag && !state.disabled" :value="id"><Icon :glyph="GripVertical" /></KanbanCardHandle>
        <Menu>
          <MenuTrigger :aria-label="`Actions for ${id}`" :disabled="state.disabled" :class="smallKey"><Icon :glyph="Ellipsis" /></MenuTrigger>
          <MenuContent class="min-w-36" align="end">
            <MenuItem value="details" @select="emit('details', id)">Open details</MenuItem>
            <template v-if="writable">
              <MenuItem value="move" @select="emit('move', [id])">Move card</MenuItem>
              <MenuItem value="edit" @select="api.edit('card', column, id)">Edit title</MenuItem>
              <MenuItem value="remove" destructive @select="api.requestRemoveCard(id)">Remove card</MenuItem>
            </template>
          </MenuContent>
        </Menu>
      </KanbanActions>
    </div>
    <KanbanCardCover v-if="covers && id === 'CHK-171'" :value="id"><ReleaseCover /></KanbanCardCover>
    <InlineEditor v-if="editing" />
    <KanbanCardTitle v-else :value="id">
      <button type="button" :title="title" :data-kanban-detail="id" class="block w-full rounded-sm text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" :disabled="state.disabled" @click="emit('details', id)">{{ title }}</button>
    </KanbanCardTitle>
    <KanbanCardMeta v-if="meta" :value="id" class="flex min-w-0 items-center justify-between gap-2">
      <Badge variant="secondary">{{ detail?.label || meta.label }}</Badge>
      <span class="ms-auto flex items-center gap-2">
        <span v-if="meta.date" class="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"><Icon :glyph="CalendarDays" />{{ detail?.due || meta.date }}</span>
        <Avatar size="sm" role="img" :aria-label="owners[meta.owner]"><AvatarFallback>{{ meta.owner }}</AvatarFallback></Avatar>
      </span>
    </KanbanCardMeta>
  </KanbanCard>
</template>
