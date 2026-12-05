<script lang="ts">
  import {
    Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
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
        <KanbanColumnReason value={column} />
        <KanbanColumnBody value={column}>
          <KanbanList value={column}>
            {#each value.cardOrder[column] as id (id)}
              <KanbanCard value={id}>
                <span class="text-xs tabular-nums text-muted-foreground">{id}</span>
                <KanbanCardHandle value={id} data-kanban-chrome="true" class="absolute end-2 top-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-grip-vertical" aria-hidden="true">
                    <circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle>
                    <circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle>
                  </svg>
                </KanbanCardHandle>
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
