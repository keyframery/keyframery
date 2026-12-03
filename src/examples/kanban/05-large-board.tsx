// Large board
// Ten columns contain 5,000 cards. Enter an order ID such as ORD-1499 to reveal and focus an off-screen card.
import KanbanDemo from "@/demos/kanban"

export default function LargeBoard() {
  return <KanbanDemo fixture="large" autoplay={false} />
}
