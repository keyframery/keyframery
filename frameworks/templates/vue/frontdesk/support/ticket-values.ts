import { onMounted, onScopeDispose, ref } from "vue"

import { NOW, type Ticket } from "../data"
import type { PeopleMessage, PeopleT } from "../people-strings"
import { ticketNow } from "../ticket-metrics"

export const path = "/support/tickets"
export const statusLabels = { open: "Open", pending: "Pending", resolved: "Resolved", closed: "Closed" } as const satisfies Record<Ticket["status"], string>
export const priorityLabels = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" } as const satisfies Record<Ticket["priority"], string>
export const channelLabels = { email: "Email", chat: "Chat", web: "Web" } as const satisfies Record<Ticket["channel"], string>
export const slaLabels = { met: "On time", breached: "Breached", pending: "Counting down", none: "No active SLA" } as const
export const options = (labels: Record<string, PeopleMessage>, t: PeopleT) => Object.entries(labels).map(([value, label]) => ({ value, label: t(label) }))
export const filterKeys = ["status", "priority", "assignee", "sla", "channel"] as const
export const pageSizes = [10, 20, 50]
export const activityOrder = (a: Ticket, b: Ticket) => b.updatedAt.localeCompare(a.updatedAt) || b.number - a.number

export function useSlaClock() {
  const now = ref(NOW)
  let timer: number | undefined
  onMounted(() => {
    const tick = () => { now.value = ticketNow() }
    tick()
    timer = window.setInterval(tick, 15_000)
  })
  onScopeDispose(() => {
    if (timer !== undefined) window.clearInterval(timer)
  })
  return now
}
