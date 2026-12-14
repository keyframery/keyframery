import { createMemo, For } from "solid-js"
import {
  Kanban, KanbanViewport, KanbanColumn, KanbanColumnHeader, KanbanColumnTitle, KanbanColumnCount,
  KanbanColumnBody, KanbanList, KanbanCard, KanbanCardHandle, KanbanCardTitle, KanbanCardMeta, KanbanEmpty,
  type KanbanValue,
} from "@/components/keyframery/kanban"

type Card = { id: string; title: string; meta: string; stage: string }
type PipelineProps = {
  name: string
  columns: { id: string; title: string }[]
  cards: Card[]
  readOnly: boolean
  open(id: string): void
  move(order: Record<string, string[]>): void
}

export function Pipeline(props: PipelineProps) {
  const cards = createMemo(() => new Map(props.cards.map(card => [card.id, card])))
  const value = createMemo<KanbanValue>(() => ({
    columnOrder: props.columns.map(column => column.id),
    columns: Object.fromEntries(props.columns.map(column => [column.id, column])),
    cards: Object.fromEntries(props.cards.map(card => [card.id, { id: card.id, title: card.title }])),
    cardOrder: Object.fromEntries(props.columns.map(column => [
      column.id, props.cards.filter(card => card.stage === column.id).map(card => card.id),
    ])),
  }))
  return <Kanban label={props.name} value={value()} readOnly={props.readOnly} allowColumnDrag={false}
    onValueChange={(next, details) => {
      if (props.readOnly || details.command.type !== "move-cards") return details.cancel()
      props.move(next.cardOrder)
    }}>
    <KanbanViewport>
      <For each={value().columnOrder}>{column =>
        <KanbanColumn value={column}>
          <KanbanColumnHeader value={column}>
            <KanbanColumnTitle value={column} />
            <KanbanColumnCount value={column} />
          </KanbanColumnHeader>
          <KanbanColumnBody value={column}>
            <KanbanList value={column}>
              <For each={value().cardOrder[column]}>{id =>
                <KanbanCard value={id}>
                  <KanbanCardHandle value={id} data-kanban-chrome="true" class="absolute end-2 top-2">
                    <svg viewBox="0 0 16 16" class="size-4" aria-hidden="true" fill="currentColor">
                      {[4, 8, 12].map(y => <><circle cx="6" cy={y} r="1" /><circle cx="10" cy={y} r="1" /></>)}
                    </svg>
                  </KanbanCardHandle>
                  <KanbanCardTitle value={id} class="pe-6" />
                  <KanbanCardMeta value={id}>{cards().get(id)?.meta}</KanbanCardMeta>
                  <button data-kanban-chrome="true" class="mt-2 text-xs underline underline-offset-2"
                    onClick={() => props.open(id)}>View details</button>
                </KanbanCard>
              }</For>
            </KanbanList>
            {!value().cardOrder[column].length && <KanbanEmpty>Nothing here yet</KanbanEmpty>}
          </KanbanColumnBody>
        </KanbanColumn>
      }</For>
    </KanbanViewport>
  </Kanban>
}
