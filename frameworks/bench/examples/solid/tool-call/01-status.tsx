import { ToolCall } from "@/components/keyframery/tool-call"

export default function ToolCallStatus() {
  const startedAt = Date.now()
  return (
    <div class="flex w-full max-w-[420px] flex-col gap-2">
      <ToolCall name="find_order" title="Looked up order #1048" status="done" input={{ order_id: "1048" }} output={{ status: "shipped" }} duration={420} />
      <ToolCall name="send_email" title="Writing to Priya" status="running" input={{ to: "priya@example.com" }} startedAt={startedAt} />
      <ToolCall name="issue_refund" title="Refund £84.00" status="approval" input={{ order_id: "1048", amount: 84 }} />
      <ToolCall name="cancel_order" title="Cancel order #1048" status="denied" input={{ order_id: "1048" }} />
      <ToolCall name="notify_courier" title="Tell the courier" status="pending" input={{ carrier: "royal_mail" }} />
    </div>
  )
}
