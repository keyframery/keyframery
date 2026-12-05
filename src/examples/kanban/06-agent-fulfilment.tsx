// Agent fulfilment
// Find ORD-1042 through the agent bridge, move it to Shipped and request removal. The final press requires approval.
import KanbanDemo from "@/demos/kanban"

export default function AgentFulfilment() {
  return <KanbanDemo fixture="fulfilment" autoplay={false} />
}
