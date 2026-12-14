import { Button } from "@/components/keyframery/button"
import { createSignal } from "solid-js"
import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount, KanbanColumnReason,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
  type KanbanValue,
} from "@/components/keyframery/kanban"

const initial: KanbanValue = {
  columnOrder: ["ready", "review", "done"],
  columns: {
    ready: { id: "ready", title: "Ready" },
    review: { id: "review", title: "In review", wipLimit: 2 },
    done: { id: "done", title: "Released" },
  },
  cards: {
    "CHK-171": { id: "CHK-171", title: "Recalculate shipping" },
    "CHK-176": { id: "CHK-176", title: "Verify saved cards" },
    "CHK-184": { id: "CHK-184", title: "Send the receipt" },
  },
  cardOrder: { ready: ["CHK-171", "CHK-176"], review: ["CHK-184"], done: [] },
}

export default function Example() {
  const [value, setValue] = createSignal(initial)
  const [retry, setRetry] = createSignal<KanbanValue | null>(null)
  let rejectFirst = true
  return (
    <>
    {retry() && <Button onClick={() => { setValue(retry()!); setRetry(null) }}>Retry save</Button>}
    <Kanban
      label="Checkout release"
      value={value()}
      onValueChange={(next, details) => {
        if (rejectFirst) {
          rejectFirst = false
          details.cancel()
          setRetry(next)
          return
        }
        setRetry(null)
        setValue(next)
      }}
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
                    <KanbanCardMeta value={id}>Checkout</KanbanCardMeta>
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
