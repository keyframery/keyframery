<script setup lang="ts">
import { KanbanColumnPicker, useKanban, useKanbanState } from "@/components/keyframery/kanban"

import type { Board } from "../data"
import { count } from "../format"
import { useLanguage } from "../i18n"
import { Choice } from "../kit"
import { useStageTitle, useTaskText } from "../tasks-strings"

defineOptions({ inheritAttrs: false })
defineProps<{ board: Board }>()
const api = useKanban()
const activeColumn = useKanbanState((state) => state.activeColumn)
const orders = useKanbanState((state) => state.value.cardOrder)
const language = useLanguage()
const taskText = useTaskText()
const stage = useStageTitle()
</script>

<template>
  <KanbanColumnPicker class="mb-2 [&>[data-slot=select-trigger]]:w-full">
    <Choice
      :label="taskText('Stage')"
      :value="activeColumn || board.columns[0]?.id || null"
      :options="board.columns.map((column) => ({ value: column.id, label: `${stage(column.title)} (${count(orders[column.id]?.length ?? 0, language)})` }))"
      @change="api.showColumn"
    />
  </KanbanColumnPicker>
</template>
