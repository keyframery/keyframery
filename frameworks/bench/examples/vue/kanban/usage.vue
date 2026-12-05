<script setup lang="ts">
import { shallowRef } from "vue"
import { GripVertical } from "@lucide/vue"

import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
  type KanbanChangeDetails, type KanbanValue,
} from "@/components/keyframery/kanban"

const value = shallowRef<KanbanValue>({
  columnOrder: ["packing", "shipped"],
  columns: { packing: { id: "packing", title: "Packing" }, shipped: { id: "shipped", title: "Shipped", wipLimit: 4 } },
  cards: { "ORD-1042": { id: "ORD-1042", title: "Replacement filter" } },
  cardOrder: { packing: ["ORD-1042"], shipped: [] },
})

function update(next: KanbanValue, details: KanbanChangeDetails) {
  if (!window.navigator.onLine) { details.cancel(); return }
  value.value = next
}
</script>

<template>
  <Kanban label="Order fulfilment" :value="value" :on-value-change="update">
    <KanbanViewport>
      <KanbanColumn v-for="column in value.columnOrder" :key="column" :value="column">
        <KanbanColumnHeader :value="column">
          <KanbanColumnTitle :value="column" />
          <KanbanColumnCount :value="column" />
        </KanbanColumnHeader>
        <KanbanColumnReason :value="column" />
        <KanbanColumnBody :value="column">
          <KanbanList :value="column">
            <KanbanCard v-for="id in value.cardOrder[column]" :key="id" :value="id">
              <span class="text-xs tabular-nums text-muted-foreground">{{ id }}</span>
              <KanbanCardHandle :value="id" data-kanban-chrome="true" class="absolute end-2 top-2">
                <GripVertical aria-hidden="true" :size="16" :stroke-width="1.5" />
              </KanbanCardHandle>
              <KanbanCardTitle :value="id" />
              <KanbanCardMeta :value="id">Warehouse A</KanbanCardMeta>
            </KanbanCard>
          </KanbanList>
          <KanbanEmpty v-if="!value.cardOrder[column].length">No shipments yet</KanbanEmpty>
        </KanbanColumnBody>
      </KanbanColumn>
    </KanbanViewport>
  </Kanban>
</template>
