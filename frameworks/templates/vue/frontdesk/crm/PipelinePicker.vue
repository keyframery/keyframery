<script setup lang="ts">
import { KanbanColumnPicker, useKanban, useKanbanState } from "@/components/keyframery/kanban"

import type { DealStage } from "../data"
import { translate, useLanguage, useT } from "../i18n"
import { Choice } from "../kit"

defineProps<{ stages: DealStage[] }>()
const board = useKanban()
const t = useT()
const language = useLanguage()
const active = useKanbanState((state) => state.activeColumn)
</script>

<template>
  <KanbanColumnPicker>
      <Choice :label='t("Pipeline stage")' :value="active || stages[0]?.id || null" :options="stages.map((stage) => ({ value: stage.id, label: translate(language, stage.name) }))" @change="(stage) => board.showColumn(stage)" />
    </KanbanColumnPicker>
</template>
