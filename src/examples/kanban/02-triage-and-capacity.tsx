// Triage and capacity
// Two cards are selected. Move them together, filter the queue, or expand the Shipped column.
import KanbanDemo from "@/demos/kanban"

export default function TriageAndCapacity() {
  return <KanbanDemo fixture="triage" density="compact" autoplay={false} />
}
