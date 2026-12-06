<script setup lang="ts">
import { Ellipsis, GripVertical } from "@lucide/vue"
import { computed } from "vue"

import {
  Kanban, KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle, KanbanColumn, KanbanColumnBody, KanbanColumnCount,
  KanbanColumnHeader, KanbanColumnTitle, KanbanEmpty, KanbanList, KanbanViewport, type KanbanChangeDetails, type KanbanValue,
} from "@/components/keyframery/kanban"
import { Roll } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuTrigger } from "@/components/keyframery/menu"

import { candidateStages, type Candidate, type CandidateStage, type Job } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { icon, InlineLink, PersonAvatar } from "../kit"
import { counted, fill } from "../team-strings"
import { candidatePath, stageColor, stageName, type MoveCandidate } from "./hiring-data"
import StageMenuItems from "./StageMenuItems.vue"
import StagePicker from "./StagePicker.vue"

const props = withDefaults(defineProps<{ candidates: Candidate[]; jobs: Job[]; editable: boolean; move: MoveCandidate; showJob?: boolean }>(), { showJob: true })
const t = useT()
const format = useDashboardFormat()
const entries = computed(() => [...props.candidates].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)))
const jobTitles = computed(() => new Map(props.jobs.map((job) => [job.id, job.title])))
const columns = computed(() => candidateStages.map((stage) => ({ ...stage, rows: entries.value.filter((row) => row.stage === stage.id) })))
const value = computed<KanbanValue>(() => ({
  columns: Object.fromEntries(candidateStages.map((stage) => [stage.id, { id: stage.id, title: t(stageName(stage.id)) }])),
  cards: Object.fromEntries(entries.value.map((candidate) => [candidate.id, { id: candidate.id, title: candidate.name }])),
  cardOrder: Object.fromEntries(columns.value.map((stage) => [stage.id, stage.rows.map((row) => row.id)])),
  columnOrder: candidateStages.map((stage) => stage.id),
}))
const canApply = (command: KanbanChangeDetails["command"]) => command.type === "move-cards" && command.move.from.length === 1 &&
  command.move.from[0].columnId !== command.move.to.columnId ? true : t("Candidates are ordered by application date within each stage.")
function change(_next: KanbanValue, details: KanbanChangeDetails) {
  if (details.command.type !== "move-cards") return
  const { from, to } = details.command.move
  const row = props.candidates.find((candidate) => candidate.id === from[0]?.cardId)
  if (!row || !props.move(row, to.columnId as CandidateStage)) details.cancel()
}
</script>

<template>
  <Kanban :label="t('Candidate pipeline')"
    :instructions="t('Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.')"
    class="[--kanban-column-width:max(11rem,calc((100%_-_5.5rem)/6))] [--kanban-list-height:30rem]"
    :value="value" :read-only="!editable" :allow-column-drag="false" :on-value-change="change" :can-apply="canApply">
    <StagePicker />
    <KanbanViewport>
      <KanbanColumn v-for="stage in columns" :key="stage.id" :value="stage.id">
        <KanbanColumnHeader :value="stage.id" class="pe-2 @max-[36.25rem]/kf-kanban:min-h-0 @max-[36.25rem]/kf-kanban:h-0 @max-[36.25rem]/kf-kanban:overflow-hidden @max-[36.25rem]/kf-kanban:py-0">
          <span data-kanban-status-icon aria-hidden="true" class="size-1.5 shrink-0 rounded-full" :style="{ background: stageColor[stage.id] }" />
          <KanbanColumnTitle :value="stage.id">
            <template #render="{ props, children }"><h3 v-bind="props"><component :is="children" /></h3></template>
          </KanbanColumnTitle>
          <KanbanColumnCount :value="stage.id" :aria-label="counted(t, stage.rows.length, '{count} card', '{count} cards')" class="ms-auto" v-slot="{ state }">
            <Roll :text="format.number(state.projected)" class="[mask-image:none]" />
          </KanbanColumnCount>
        </KanbanColumnHeader>
        <KanbanColumnBody :value="stage.id">
          <KanbanList :value="stage.id" :aria-label="fill(t('{stage} cards'), { stage: t(stageName(stage.id)) })">
            <KanbanCard v-for="candidate in stage.rows" :key="candidate.id" :value="candidate.id" class="gap-2">
              <div class="flex min-w-0 items-start gap-2">
                <PersonAvatar :person="candidate" />
                <KanbanCardTitle :value="candidate.id" class="min-w-0 flex-1">
                  <InlineLink :to="candidatePath(candidate.id)" class="text-start whitespace-normal">{{ candidate.name }}</InlineLink>
                </KanbanCardTitle>
                <KanbanCardHandle v-if="editable" :value="candidate.id" :aria-label="fill(t('Move {name}'), { name: candidate.name })" class="-mt-0.5 -me-1 shrink-0">
                  <GripVertical v-bind="icon" class="size-3.5" />
                </KanbanCardHandle>
              </div>
              <KanbanCardMeta v-if="showJob && jobTitles.get(candidate.jobId)" :value="candidate.id" class="-mt-1 truncate">{{ jobTitles.get(candidate.jobId) }}</KanbanCardMeta>
              <div class="flex items-center justify-between gap-1.5 text-xs text-muted-foreground">
                <span class="min-w-0 truncate">{{ fill(t("Applied {date}"), { date: format.day(candidate.appliedAt) }) }}</span>
                <Menu v-if="editable">
                  <MenuTrigger :aria-label="fill(t('Stage actions for {name}'), { name: candidate.name })">
                    <template #render="{ props }"><Button v-bind="props" variant="ghost" size="icon-sm" class="-me-1 shrink-0"><Ellipsis v-bind="icon" /></Button></template>
                  </MenuTrigger>
                  <MenuContent><StageMenuItems :candidate="candidate" :move="move" /></MenuContent>
                </Menu>
              </div>
            </KanbanCard>
          </KanbanList>
          <KanbanEmpty v-if="!stage.rows.length">{{ t("No candidates in this stage") }}</KanbanEmpty>
        </KanbanColumnBody>
      </KanbanColumn>
    </KanbanViewport>
  </Kanban>
</template>
