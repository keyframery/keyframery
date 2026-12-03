<script lang="ts">
  import {
    Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount,
    KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
    type KanbanValue, type KanbanChangeDetails,
  } from "$lib/components/keyframery/kanban"

  let value = $state.raw<KanbanValue>({
    columnOrder: ["packing", "shipped"],
    columns: { packing: { id: "packing", title: "Packing" }, shipped: { id: "shipped", title: "Shipped", wipLimit: 4 } },
    cards: { "ORD-1042": { id: "ORD-1042", title: "Replacement filter" } },
    cardOrder: { packing: ["ORD-1042"], shipped: [] },
  })

  function onValueChange(next: KanbanValue, details: KanbanChangeDetails) {
    if (!window.navigator.onLine) {
      details.cancel()
      return
    }
    value = next
  }
</script>

<Kanban label="Order fulfilment" {value} {onValueChange}>
  <KanbanViewport>
    {#each value.columnOrder as column (column)}
      <KanbanColumn value={column}>
        <KanbanColumnHeader value={column}>
          <KanbanColumnTitle value={column} />
          <KanbanColumnCount value={column} />
        </KanbanColumnHeader>
        <KanbanColumnBody value={column}>
          <KanbanList value={column}>
            {#each value.cardOrder[column] as id (id)}
              <KanbanCard value={id}>
                <KanbanCardHandle value={id}>⠿</KanbanCardHandle>
                <KanbanCardTitle value={id} />
                <KanbanCardMeta value={id}>Warehouse A</KanbanCardMeta>
              </KanbanCard>
            {/each}
          </KanbanList>
          {#if !value.cardOrder[column].length}<KanbanEmpty>No shipments yet</KanbanEmpty>{/if}
        </KanbanColumnBody>
      </KanbanColumn>
    {/each}
  </KanbanViewport>
</Kanban>
