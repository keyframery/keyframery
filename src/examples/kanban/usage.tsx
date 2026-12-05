"use client"

import * as React from "react"
import { GripVertical } from "lucide-react"

import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
  type KanbanValue,
} from "@/components/ui/kanban"

const initial: KanbanValue = {
  columnOrder: ["packing", "shipped"],
  columns: { packing: { id: "packing", title: "Packing" }, shipped: { id: "shipped", title: "Shipped", wipLimit: 4 } },
  cards: { "ORD-1042": { id: "ORD-1042", title: "Replacement filter" } },
  cardOrder: { packing: ["ORD-1042"], shipped: [] },
}

export default function Example() {
  const [value, setValue] = React.useState(initial)
  return (
    <Kanban
      label="Order fulfilment"
      value={value}
      onValueChange={(next, details) => {
        if (!window.navigator.onLine) { details.cancel(); return }
        setValue(next)
      }}
    >
      <KanbanViewport>
        {value.columnOrder.map((column) => (
          <KanbanColumn key={column} value={column}>
            <KanbanColumnHeader value={column}>
              <KanbanColumnTitle value={column} />
              <KanbanColumnCount value={column} />
            </KanbanColumnHeader>
            <KanbanColumnReason value={column} />
            <KanbanColumnBody value={column}>
              <KanbanList value={column}>
                {value.cardOrder[column].map((id) => (
                  <KanbanCard key={id} value={id}>
                    <span className="text-xs tabular-nums text-muted-foreground">{id}</span>
                    <KanbanCardHandle value={id} data-kanban-chrome className="absolute end-2 top-2">
                      <GripVertical aria-hidden size={16} strokeWidth={1.5} />
                    </KanbanCardHandle>
                    <KanbanCardTitle value={id} />
                    <KanbanCardMeta value={id}>Warehouse A</KanbanCardMeta>
                  </KanbanCard>
                ))}
              </KanbanList>
              {!value.cardOrder[column].length && <KanbanEmpty>No shipments yet</KanbanEmpty>}
            </KanbanColumnBody>
          </KanbanColumn>
        ))}
      </KanbanViewport>
    </Kanban>
  )
}
