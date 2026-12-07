<script setup lang="ts">
import { computed } from "vue"

import {
  Kanban, KanbanColumn, KanbanColumnBody, KanbanColumnCount, KanbanColumnHeader, KanbanColumnTitle,
  KanbanDropIndicator, KanbanEmpty, KanbanList, KanbanViewport, type KanbanChangeDetails, type KanbanValue,
} from "@/components/keyframery/kanban"

import type { Board } from "../data"
import { Roll } from "@/components/keyframery/badge"
import { count } from "../format"
import { useLanguage } from "../i18n"
import { can, useStore } from "../store"
import { useStageTitle, useTaskText } from "../tasks-strings"
import BoardColumnSelector from "./BoardColumnSelector.vue"
import TaskCard from "./TaskCard.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ board: Board; origin: string }>()
const { actions, state } = useStore()
const taskText = useTaskText()
/* The column's count names its cards and limit for a screen reader, in the reader's digits. */
const columnLabel = (id: string) => {
  const ids = value.value.cardOrder[id]
  const cards = taskText(ids.length === 1 ? "{count} card" : "{count} cards", { count: count(ids.length, language.value) })
  const limit = value.value.columns[id]?.wipLimit
  return limit === undefined ? cards : taskText("{cards}, limit {limit}", { cards, limit: count(limit, language.value) })
}
const countText = ({ projected, limit }: { projected: number; limit?: number }) =>
  limit === undefined ? count(projected, language.value) : `${count(projected, language.value)} / ${count(limit, language.value)}`
const language = useLanguage()
const stage = useStageTitle()
const writable = computed(() => can(state, "tasks:write"))
const items = computed(() => state.tasks.filter((task) => task.boardId === props.board.id).sort((a, b) => a.position - b.position))
const byId = computed(() => new Map(items.value.map((task) => [task.id, task])))
const value = computed<KanbanValue>(() => ({
  columnOrder: props.board.columns.map((column) => column.id),
  columns: Object.fromEntries(props.board.columns.map((column) => [column.id, column])),
  cards: Object.fromEntries(items.value.map((task) => [task.id, { id: task.id, title: task.title }])),
  cardOrder: Object.fromEntries(props.board.columns.map((column) => [column.id, items.value.filter((task) => task.status === column.id).map((task) => task.id)])),
}))

function move(next: KanbanValue, { command }: KanbanChangeDetails) {
  if (command.type !== "move-cards" || command.move.cardIds.length !== 1) return
  const [id] = command.move.cardIds
  const column = props.board.columns.find((candidate) => candidate.id === command.move.to.columnId)
  if (!column) return
  const ordered = next.cardOrder[column.id]
  const index = ordered.indexOf(id)
  if (index < 0) return
  const before = byId.value.get(ordered[index - 1])?.position
  const after = byId.value.get(ordered[index + 1])?.position
  const position = before === undefined ? (after ?? 100) - 100 : after === undefined ? before + 100 : (before + after) / 2
  actions.moveTask(id, column.id, position)
}
</script>

<template>
  <Kanban
    :label="board.title"
    :value="value"
    :on-value-change="move"
    :instructions="taskText('Use the task grip to move a card. Press Space to pick up a card, use the arrow keys to move it, and press Space to drop.')"
    :read-only="!writable"
    :allow-card-drag="writable"
    :allow-column-drag="false"
    :selectable="false"
    :density="state.appearance.density === 'compact' ? 'compact' : 'comfortable'"
    class="min-w-0 [--kanban-column-width:max(12.25rem,calc((100%_-_3rem)/5))] [--kanban-list-height:min(60dvh,36rem)] [--kanban-card-padding:0.625rem]"
  >
    <BoardColumnSelector :board="board" />
    <KanbanViewport>
      <KanbanColumn v-for="column in board.columns" :key="column.id" :value="column.id" class="border border-border/65">
        <KanbanColumnHeader :value="column.id">
          <span aria-hidden="true" data-kanban-status-icon="" class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: column.color }" />
          <KanbanColumnTitle :value="column.id">
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ stage(column.title) }}
          </KanbanColumnTitle>
          <KanbanColumnCount :value="column.id" :aria-label="columnLabel(column.id)" class="ms-auto rounded-full bg-background px-1.5" v-slot="{ state: counter }">
            <span class="sr-only">{{ countText(counter) }}</span>
            <Roll :text="countText(counter)" class="[mask-image:none]" />
          </KanbanColumnCount>
        </KanbanColumnHeader>
        <KanbanColumnBody :value="column.id">
          <KanbanList :value="column.id" :aria-label="taskText('Cards in {stage}', { stage: stage(column.title) })">
            <TaskCard v-for="id in value.cardOrder[column.id]" :key="id" :task="byId.get(id)!" :writable="writable" :origin="origin" />
          </KanbanList>
          <KanbanEmpty v-if="!value.cardOrder[column.id].length" class="py-3">{{ taskText("No tasks in this stage") }}</KanbanEmpty>
        </KanbanColumnBody>
        <KanbanDropIndicator :value="column.id" />
      </KanbanColumn>
    </KanbanViewport>
  </Kanban>
</template>
