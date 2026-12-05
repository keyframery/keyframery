// Controlled save
// The first move rolls back to its original slot. Retry sends it again against the current board.
import KanbanDemo from "@/demos/kanban"

export default function ControlledSave() {
  return <KanbanDemo fixture="save" autoplay={false} />
}
