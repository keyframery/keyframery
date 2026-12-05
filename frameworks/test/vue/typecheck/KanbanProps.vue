<script setup lang="ts">
import { shallowRef } from "vue"
import {
  Kanban, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanColumn, KanbanColumnBody,
  KanbanColumnHeader, KanbanColumnTitle, KanbanList, KanbanViewport,
  type KanbanChangeDetails, type KanbanValue,
} from "@/components/keyframery/kanban"

const board = shallowRef<KanbanValue>({
  columnOrder: ["triage"],
  columns: { triage: { id: "triage", title: "Triage" } },
  cardOrder: { triage: ["ISSUE-22"] },
  cards: { "ISSUE-22": { id: "ISSUE-22", title: "Confirm retry states" } },
})
const selected = shallowRef<string[]>([])
const collapsed = shallowRef<string[]>([])

function checkChange(_next: KanbanValue, details: KanbanChangeDetails) {
  if (!details.operationId) details.cancel()
}
</script>

<template>
  <Kanban v-model:value="board" v-model:selected="selected" v-model:collapsed="collapsed" :on-value-change="checkChange" label="Delivery" speed="fast">
    <KanbanViewport>
      <KanbanColumn value="triage">
        <KanbanColumnHeader value="triage"><KanbanColumnTitle value="triage" /></KanbanColumnHeader>
        <KanbanColumnBody value="triage">
          <KanbanList value="triage">
            <KanbanCard value="ISSUE-22">
              <KanbanCardHandle value="ISSUE-22">Move</KanbanCardHandle>
              <KanbanCardTitle v-slot="{ state }" value="ISSUE-22">{{ state.text }}</KanbanCardTitle>
            </KanbanCard>
          </KanbanList>
        </KanbanColumnBody>
      </KanbanColumn>
    </KanbanViewport>
  </Kanban>
  <!-- @vue-expect-error -->
  <Kanban :value="123" />
  <!-- @vue-expect-error -->
  <KanbanCard :value="123" />
</template>
