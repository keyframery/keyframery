<script setup lang="ts">
import { computed } from "vue"
import { Circle, CircleCheck, Ellipsis, GripVertical, PanelRightOpen, Plus } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"
import { KanbanActions, KanbanAddTrigger, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody, KanbanColumnCount, KanbanColumnHandle, KanbanColumnHeader, KanbanColumnReason, KanbanColumnTitle, KanbanDropIndicator, KanbanEmpty, KanbanList, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import Ticket from "./Ticket.vue"
import { ghost, sameFields, writable, type Detail } from "./fixtures"

const props = defineProps<{ id: string; metadata: boolean; counts: boolean; covers: boolean; details: Record<string, Detail> }>()
const emit = defineEmits<{ details: [id: string]; move: [ids: string[]]; limit: [id: string] }>()
const api = useKanban()
const state = useKanbanState(s => ({
  column: s.value.columns[props.id],
  order: s.value.columnOrder,
  ids: s.value.cardOrder[props.id],
  filter: s.visibleCardIds,
  window: s.windowing ? s.windows[props.id] : undefined,
  editor: s.editor?.columnId === props.id ? s.editor : null,
  folded: s.collapsed.includes(props.id),
  editable: writable(s),
  canDrag: s.allowColumnDrag,
  disabled: s.disabled,
  large: Boolean(s.windowing),
  keepComposer: s.revision === undefined,
}), sameFields)
const index = computed(() => state.value.order.indexOf(props.id))
const visible = computed(() => {
  const { ids, filter } = state.value
  return filter ? ids.filter(id => filter.includes(id)) : ids
})
const mounted = computed(() => state.value.window?.items.map(item => item.key) ?? visible.value)
const addingCard = computed(() => state.value.editor?.kind === "card" && !state.value.editor.cardId)
const topComposer = computed(() => addingCard.value && state.value.editor?.placement === "top")
</script>

<template>
  <KanbanColumn v-if="state.column && state.ids" :value="id">
    <KanbanColumnHeader :value="id">
      <span data-kanban-status-icon="true" :data-shipped="id === 'shipped' ? '' : undefined" data-kanban-header-extra="true">
        <Icon v-if="id === 'shipped' || !['progress', 'review'].includes(id)" :glyph="id === 'shipped' ? CircleCheck : Circle" />
        <svg v-else aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.5" />
          <path :d="id === 'progress' ? 'M12 12V4a8 8 0 0 1 8 8Z' : 'M12 12V4a8 8 0 1 1-8 8Z'" fill="currentColor" />
        </svg>
      </span>
      <KanbanColumnTitle :value="id">{{ state.column.title }}</KanbanColumnTitle>
      <KanbanColumnCount v-if="counts" :value="id" />
      <KanbanActions data-kanban-header-actions="true" class="ms-auto flex shrink-0 items-center">
        <KanbanCollapseTrigger v-if="state.folded" :value="id"><Icon :glyph="PanelRightOpen" /></KanbanCollapseTrigger>
        <template v-else-if="!state.disabled">
          <KanbanColumnHandle v-if="state.editable && state.canDrag" data-kanban-intent="true" :value="id"><Icon :glyph="GripVertical" /></KanbanColumnHandle>
          <KanbanAddTrigger v-if="state.editable" data-kanban-intent="true" placement="top" kind="card" :value="id"><Icon :glyph="Plus" /></KanbanAddTrigger>
          <span data-kanban-intent="true">
            <Menu presentation="popover">
              <MenuTrigger :aria-label="`Actions for ${state.column.title}`">
                <template #render="{ props: trigger }">
                  <Button v-bind="trigger" variant="ghost" size="icon-sm" :class="ghost"><Icon :glyph="Ellipsis" /></Button>
                </template>
              </MenuTrigger>
              <MenuContent class="min-w-40" align="end">
                <MenuItem v-if="state.editable" value="rename" @select="api.edit('column', id)">Rename column</MenuItem>
                <MenuItem value="collapse" @select="(event: Event) => api.setCollapsed(id, !state.folded, event)">Collapse column</MenuItem>
                <template v-if="state.editable">
                  <MenuItem value="earlier" :disabled="index === 0" @select="(event: Event) => api.moveColumn(id, index - 1, event)">Move earlier</MenuItem>
                  <MenuItem value="later" :disabled="index === state.order.length - 1" @select="(event: Event) => api.moveColumn(id, index + 1, event)">Move later</MenuItem>
                  <MenuItem value="first" :disabled="index === 0" @select="(event: Event) => api.moveColumn(id, 0, event)">Move first</MenuItem>
                  <MenuItem value="last" :disabled="index === state.order.length - 1" @select="(event: Event) => api.moveColumn(id, state.order.length - 1, event)">Move last</MenuItem>
                  <MenuItem value="limit" @select="emit('limit', id)">Set limit</MenuItem>
                  <MenuItem value="remove" destructive :disabled="state.ids.length !== 0" @select="api.requestRemoveColumn(id)">Remove column</MenuItem>
                </template>
              </MenuContent>
            </Menu>
          </span>
        </template>
      </KanbanActions>
    </KanbanColumnHeader>
    <KanbanColumnReason :value="id" />
    <InlineEditor v-if="state.editor?.kind === 'column'" />
    <KanbanColumnBody :value="id" :class="!state.large ? 'max-h-[var(--kanban-demo-list-height,33rem)]' : undefined">
      <template v-if="!state.folded">
        <InlineEditor v-if="topComposer" :repeat="state.keepComposer" />
        <KanbanList :value="id">
          <Ticket v-for="card in mounted" :key="card" :id="card" :column="id" :metadata="metadata" :covers="covers" :detail="details[card]"
            @details="emit('details', $event)" @move="emit('move', $event)" />
        </KanbanList>
        <KanbanEmpty v-if="!visible.length && !addingCard">{{ state.filter ? "No matching cards" : id === "shipped" ? "Nothing shipped yet" : "No cards yet" }}</KanbanEmpty>
        <InlineEditor v-if="addingCard && !topComposer" :repeat="state.keepComposer" />
        <KanbanAddTrigger v-if="!addingCard && state.editable" data-kanban-foot-add="true" kind="card" :value="id"><Icon :glyph="Plus" />Add card</KanbanAddTrigger>
      </template>
    </KanbanColumnBody>
    <KanbanDropIndicator :value="id" />
  </KanbanColumn>
</template>
