import { createSignal } from "solid-js"
import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, useKanbanState,
  type KanbanValue,
} from "@/components/keyframery/kanban"

const initial: KanbanValue = { columns: {}, columnOrder: [], cards: {}, cardOrder: {} }
for (let i = 0; i < 10; i++) {
  const id = "stage-" + i
  initial.columnOrder.push(id)
  initial.columns[id] = { id, title: "Stage " + (i + 1) }
  initial.cardOrder[id] = Array.from({ length: 500 }, (_, row) => {
    const key = "ORD-" + (1000 + i * 500 + row)
    initial.cards[key] = { id: key, title: "Shipment " + key }
    return key
  })
}

function Cards(props: { column: string }) {
  const items = useKanbanState((state) => state.windows[props.column]?.items ?? [])
  return <>{items().map(({ key }) => (
    <KanbanCard value={String(key)}>
      <KanbanCardHandle value={String(key)}>⠿</KanbanCardHandle>
      <KanbanCardTitle value={String(key)} />
    </KanbanCard>
  ))}</>
}

export default function Example() {
  const [value, setValue] = createSignal(initial)
  return (
    <Kanban
      label="Order fulfilment" windowing={{ estimatedCardHeight: 72, overscan: 5 }}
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
                <Cards column={column} />
              </KanbanList>
            </KanbanColumnBody>
          </KanbanColumn>
        ))}
      </KanbanViewport>
    </Kanban>
  )
}
