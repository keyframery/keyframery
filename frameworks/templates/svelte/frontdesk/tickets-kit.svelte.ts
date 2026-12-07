import { NOW, type Ticket } from "./data"
import { ticketNow } from "./ticket-metrics"
import type { PeopleMessage, PeopleT } from "./people-strings"

export const ticketsPath = "/support/tickets"
export const ticketPath = (id: string) => `${ticketsPath}/${encodeURIComponent(id)}`
export const statusLabels = { open: "Open", pending: "Pending", resolved: "Resolved", closed: "Closed" } as const
export const priorityLabels = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" } as const
export const channelLabels = { email: "Email", chat: "Chat", web: "Web" } as const
export const slaLabels = { met: "On time", breached: "Breached", pending: "Counting down", none: "No active SLA" } as const
export const options = (labels: Record<string, PeopleMessage>, t: PeopleT) =>
  Object.entries(labels).map(([value, label]) => ({ value, label: t(label) }))

export const activityOrder = (a: Ticket, b: Ticket) => b.updatedAt.localeCompare(a.updatedAt) || b.number - a.number

export function useSlaClock() {
  let now = $state(NOW)
  $effect(() => {
    const tick = () => { now = ticketNow() }
    tick()
    const handle = window.setInterval(tick, 15_000)
    return () => window.clearInterval(handle)
  })
  return () => now
}
