// Triage and capacity
// Compact rows keep titles in view. Use the selection toolbar to move cards and see which columns are full.
import KanbanDemo from "@/demos/kanban"

export default function TriageAndCapacity() {
  return <KanbanDemo fixture="triage" density="compact" autoplay={false} />
}
