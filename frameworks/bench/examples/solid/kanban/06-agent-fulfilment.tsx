import { createAgent } from "@ui-sdk/solid/agent"
import { Button } from "@/components/keyframery/button"
import { createSignal } from "solid-js"
import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
  type KanbanValue,
} from "@/components/keyframery/kanban"

const initial: KanbanValue = {
  columnOrder: ["packing", "shipped"],
  columns: { packing: { id: "packing", title: "Packing" }, shipped: { id: "shipped", title: "Shipped", wipLimit: 4 } },
  cards: { "ORD-1042": { id: "ORD-1042", title: "Replacement filter" } },
  cardOrder: { packing: ["ORD-1042"], shipped: [] },
}

export default function Example() {
  const [value, setValue] = createSignal(initial)
  async function run(action: string, args: string[]) {
    const agent = createAgent()
    const board = agent.snapshot().find((item) => item.component === "kanban" && item.label === "Order fulfilment")
    if (board) await agent.act({ steps: [{ ref: board.ref, action, args }] })
  }
  return (
    <>
    <Button onClick={() => run("moveCard", ["ORD-1042", "shipped"])}>Ship ORD-1042</Button>
    <Button onClick={() => run("requestRemoveCard", ["ORD-1042"])}>Request removal</Button>
    <Kanban
      label="Order fulfilment"
      value={value()}
      onValueChange={setValue}
    >
      <KanbanViewport>
        {value().columnOrder.map((column) => (
          <KanbanColumn value={column}>
            <KanbanColumnHeader value={column}>
              <KanbanColumnTitle value={column} />
              <KanbanColumnCount value={column} />
            </KanbanColumnHeader>
            <KanbanColumnReason value={column} />
            <KanbanColumnBody value={column}>
              <KanbanList value={column}>
                {value().cardOrder[column].map((id) => (
                  <KanbanCard value={id}>
                    <span class="text-xs tabular-nums text-muted-foreground">{id}</span>
                    <KanbanCardHandle value={id} data-kanban-chrome class="absolute end-2 top-2">
                      <span aria-hidden="true">⠿</span>
                    </KanbanCardHandle>
                    <KanbanCardTitle value={id} />
                    <KanbanCardMeta value={id}>Warehouse A</KanbanCardMeta>
                  </KanbanCard>
                ))}
              </KanbanList>
              {!value().cardOrder[column].length && <KanbanEmpty>No shipments yet</KanbanEmpty>}
            </KanbanColumnBody>
          </KanbanColumn>
        ))}
      </KanbanViewport>
    </Kanban>
    </>
  )
}
