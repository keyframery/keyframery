import { NOW, type Ticket } from "./data"

export function isTicketActive(ticket: Ticket) {
  return !ticket.mergedIntoId && (ticket.status === "open" || ticket.status === "pending")
}

/** First-response SLA. Internal notes do not stop the timer. */
export function ticketSla(ticket: Ticket, now = NOW) {
  if (ticket.mergedIntoId) return "none"
  const due = Date.parse(ticket.slaDueAt)
  if (ticket.firstResponseAt) return Date.parse(ticket.firstResponseAt) <= due ? "met" : "breached"
  if (!isTicketActive(ticket)) return "none"
  return now >= due ? "breached" : "pending"
}

let clockStart: number | undefined

/** Start at the sample workspace's time if it is ahead of the device clock. */
export function ticketNow() {
  const now = Date.now()
  clockStart ??= now
  return Math.max(clockStart, NOW) + (now - clockStart)
}
