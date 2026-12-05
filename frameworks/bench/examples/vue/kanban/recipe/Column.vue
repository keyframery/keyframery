<script setup lang="ts">
import { computed } from "vue"
import { Circle, Ellipsis, GripVertical, PanelRightClose, PanelRightOpen, Plus } from "@lucide/vue"

import { KanbanActions, KanbanAddTrigger, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody, KanbanColumnCount, KanbanColumnHandle, KanbanColumnHeader, KanbanColumnTitle, KanbanDropIndicator, KanbanEmpty, KanbanList, useKanban, useKanbanState, visibleKanbanCards } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import Ticket from "./Ticket.vue"
import { type Detail, smallKey, statusIcon } from "./fixtures"

const props = defineProps<{ id: string; covers: boolean; details: Record<string, Detail> }>()
const emit = defineEmits<{ details: [id: string]; move: [ids: string[]] }>()
const api = useKanban()
const state = useKanbanState()
const column = computed(() => state.value.value.columns[props.id])
const ids = computed(() => state.value.value.cardOrder[props.id])
const order = computed(() => state.value.value.columnOrder)
const index = computed(() => order.value.indexOf(props.id))
const visible = computed(() => visibleKanbanCards(state.value, props.id))
const mounted = computed(() => state.value.windowing ? state.value.windows[props.id]?.items.map(item => item.key) ?? visible.value.slice(0, 10) : visible.value)
const folded = computed(() => state.value.collapsed.includes(props.id))
const writable = computed(() => !state.value.readOnly && !state.value.disabled && state.value.saveState.status !== "saving")
const editingTitle = computed(() => state.value.editor?.kind === "column" && state.value.editor.columnId === props.id)
const addingCard = computed(() => state.value.editor?.kind === "card" && !state.value.editor.cardId && state.value.editor.columnId === props.id)
</script>

<template>
  <KanbanColumn :value="id">
    <KanbanColumnHeader :value="id">
      <KanbanColumnHandle v-if="writable && state.allowColumnDrag && !folded" :value="id"><Icon :glyph="GripVertical" /></KanbanColumnHandle>
      <Icon v-if="!folded" :glyph="statusIcon[id] ?? Circle" />
      <KanbanColumnTitle :value="id">{{ column.title }}</KanbanColumnTitle>
      <KanbanColumnCount :value="id" />
      <KanbanActions class="ms-auto flex shrink-0 items-center">
        <KanbanCollapseTrigger :value="id"><Icon :glyph="folded ? PanelRightOpen : PanelRightClose" /></KanbanCollapseTrigger>
        <Menu v-if="writable && !folded">
          <MenuTrigger :aria-label="`Actions for ${column.title}`" :class="smallKey"><Icon :glyph="Ellipsis" /></MenuTrigger>
          <MenuContent class="min-w-36" align="end">
            <MenuItem value="rename" @select="api.edit('column', id)">Rename column</MenuItem>
            <MenuItem value="collapse" @select="(event: Event) => api.setCollapsed(id, !folded, event)">{{ folded ? "Expand column" : "Collapse column" }}</MenuItem>
            <MenuItem value="earlier" :disabled="index === 0" @select="(event: Event) => api.moveColumn(id, index - 1, event)">Move earlier</MenuItem>
            <MenuItem value="later" :disabled="index === order.length - 1" @select="(event: Event) => api.moveColumn(id, index + 1, event)">Move later</MenuItem>
            <MenuItem value="first" :disabled="index === 0" @select="(event: Event) => api.moveColumn(id, 0, event)">Move first</MenuItem>
            <MenuItem value="last" :disabled="index === order.length - 1" @select="(event: Event) => api.moveColumn(id, order.length - 1, event)">Move last</MenuItem>
            <MenuItem value="remove" destructive :disabled="ids.length !== 0" @select="api.requestRemoveColumn(id)">Remove column</MenuItem>
          </MenuContent>
        </Menu>
      </KanbanActions>
    </KanbanColumnHeader>
    <InlineEditor v-if="editingTitle" />
    <KanbanColumnBody :value="id" :class="!state.windowing ? 'max-h-[29rem]' : undefined">
      <template v-if="!folded">
        <KanbanList :value="id">
          <template v-for="card in mounted" :key="card">
            <Ticket v-if="state.value.cards[card]" :id="card" :column="id" :covers="covers" :detail="details[card]" @details="emit('details', $event)" @move="emit('move', $event)" />
          </template>
        </KanbanList>
        <KanbanEmpty v-if="!visible.length"><Icon :glyph="statusIcon[id] ?? Circle" />{{ state.visibleCardIds ? "No matching cards" : id === "shipped" ? "No cards shipped yet" : "No cards yet" }}</KanbanEmpty>
        <InlineEditor v-if="addingCard" />
        <KanbanAddTrigger v-else-if="writable" kind="card" :value="id"><Icon :glyph="Plus" />Add card</KanbanAddTrigger>
      </template>
    </KanbanColumnBody>
    <KanbanDropIndicator :value="id" />
  </KanbanColumn>
</template>
