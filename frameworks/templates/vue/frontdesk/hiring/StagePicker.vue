<script setup lang="ts">
import { KanbanColumnPicker, useKanban, useKanbanState } from "@/components/keyframery/kanban"

import { candidateStages } from "../data"
import { useT } from "../i18n"
import { Choice } from "../kit"
import { stageName } from "./hiring-data"

const board = useKanban()
const t = useT()
const active = useKanbanState((state) => state.activeColumn)
</script>

<template>
  <KanbanColumnPicker>
    <Choice :label="t('Pipeline stage')" :value="active || candidateStages[0].id"
      :options="candidateStages.map((stage) => ({ value: stage.id, label: t(stageName(stage.id)) }))" @change="board.showColumn" />
  </KanbanColumnPicker>
</template>
