<script setup lang="ts">
import { computed } from "vue"
import { ArrowLeft, ArrowRight } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"
import { KanbanColumnCount, KanbanColumnPicker, KanbanColumnReason, kanbanProjection, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import Choice from "./Choice.vue"
import Icon from "./Icon.vue"
import { sameFields, smallKey } from "./fixtures"

const props = defineProps<{ counts: boolean }>()
const api = useKanban()
const state = useKanbanState(s => ({ value: s.value, activeColumn: s.activeColumn, drag: s.drag, wipMode: s.wipMode }), sameFields)
const order = computed(() => state.value.value.columnOrder)
const index = computed(() => Math.max(0, order.value.indexOf(state.value.activeColumn)))
const active = computed(() => state.value.value.columns[order.value[index.value]])
const target = computed(() => {
  const { drag } = state.value
  const aim = drag?.kind === "card" && !drag.pointer ? drag.target : null
  return aim?.columnId !== active.value?.id ? aim : null
})
const items = computed(() => order.value.map(id => {
  const column = state.value.value.columns[id]
  const { projected, limit } = kanbanProjection(state.value, id)
  return { id, title: props.counts ? `${column.title} · ${projected}${limit === undefined ? "" : ` / ${limit}`}` : column.title }
}))
</script>

<template>
  <KanbanColumnPicker v-if="active" aria-label="Board columns">
    <Choice name="Column" virtual-focus :value="active.id" :items="items" @change="api.showColumn">
      <template v-if="counts" #value><span class="flex min-w-0 items-center gap-1"><span class="truncate">{{ active.title }}</span><span aria-hidden="true">·</span><KanbanColumnCount data-kanban-picker-count="true" :value="active.id" class="shrink-0" /></span></template>
    </Choice>
    <span dir="ltr" class="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{{ index + 1 }} / {{ order.length }}</span>
    <Button variant="ghost" :class="smallKey" aria-label="Previous column" :disabled="index === 0" @click="api.showColumn(order[index - 1])"><span class="rtl:rotate-180"><Icon :glyph="ArrowLeft" /></span></Button>
    <Button variant="ghost" :class="smallKey" aria-label="Next column" :disabled="index === order.length - 1" @click="api.showColumn(order[index + 1])"><span class="rtl:rotate-180"><Icon :glyph="ArrowRight" /></span></Button>
  </KanbanColumnPicker>
  <div v-if="target" data-kanban-mobile-aim="true" aria-hidden="true" class="text-xs text-muted-foreground">
    <span class="font-medium">{{ state.value.columns[target.columnId].title }}</span>
    <KanbanColumnCount :value="target.columnId" />
    <KanbanColumnReason :value="target.columnId" />
  </div>
</template>
