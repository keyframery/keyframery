// Controlled save
// The first move encounters a simulated revision conflict. The board rolls back and lets you retry the move.
import KanbanDemo from "@/demos/kanban"

export default function ControlledSave() {
  return <KanbanDemo fixture="save" autoplay={false} />
}
