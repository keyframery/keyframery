// Large board
// Ten stages hold 5,000 orders, and only the cards in view are rendered. Type an order such as ORD-1499 to jump to it.
import KanbanDemo from "@/demos/kanban"

export default function LargeBoard() {
  return <KanbanDemo fixture="large" autoplay={false} />
}
