import { Button } from "@/components/keyframery/button"
import { Dialog, DialogContent, DialogTitle, DialogClose } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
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
  const [selected, setSelected] = createSignal("")
  const [notes, setNotes] = createSignal<Record<string, string>>({})
  return (
    <>
    <Dialog open={!!selected()} onOpenChange={(open) => { if (!open) setSelected("") }}>
      <DialogContent>
        <DialogTitle>{value().cards[selected()]?.title}</DialogTitle>
        <Input aria-label="Card note" value={notes()[selected()] ?? ""}
          onInput={(event) => setNotes({ ...notes(), [selected()]: event.currentTarget.value })} />
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </Dialog>
    <Kanban
      label="Checkout release"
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
                    <KanbanCardTitle value={id}>
                      <Button variant="ghost" onClick={() => setSelected(id)}>{value().cards[id].title}</Button>
                    </KanbanCardTitle>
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
