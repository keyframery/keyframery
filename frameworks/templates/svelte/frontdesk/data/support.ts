import { companies, contacts } from "./crm"
import { onDay, recordId, type Attachment, type Iso } from "./shared"
import { memberId } from "./workspace"

export type TicketMessage = { id: string; authorId: string; at: Iso; body: string; internal: boolean; attachments: Attachment[] }
export type Ticket = {
  id: string
  number: number
  subject: string
  companyId: string
  contactId: string
  assigneeId?: string
  status: "open" | "pending" | "resolved" | "closed"
  priority: "low" | "normal" | "high" | "urgent"
  channel: "email" | "chat" | "web"
  createdAt: Iso
  updatedAt: Iso
  firstResponseAt?: Iso
  resolvedAt?: Iso
  slaDueAt: Iso
  csat?: number
  tags: string[]
  messages: TicketMessage[]
  mergedIntoId?: string
}

/** A saved reply. With `status` it is a macro: sending it also moves the ticket to that status. */
export type SavedReply = { id: string; title: string; body: string; status?: Ticket["status"] }
export const savedReplies: SavedReply[] = [
  { id: "reply-001", title: "Calendar sync check", body: "Could you share the affected appointment time and the name of the calendar it should appear on? We’ll review the sync on our side.", status: "pending" },
  { id: "reply-002", title: "Intake import", body: "Please attach the import template with a few test rows. Use fictional patient information for the test so we can review the format safely." },
  { id: "reply-003", title: "Resolved follow-up", body: "We’ve made the update. Please try the same steps again and let us know if the issue continues.", status: "resolved" },
]

const subjects = [
  "Times shifted after calendar sync", "Reminder not sent for recurring visit", "Invite a second location",
  "Import stopped midway", "December billing question", "Add intake link to confirmation",
  "Shared clinic room is double-booked", "Export appointment history", "Change appointment status from mobile",
  "Bookings past the closing time", "Move a care team to a new timezone", "Select a default visit length",
]
/* Days between one ticket and the next, uneven like a real queue: quiet days, busy days, a few at once. */
const ticketGaps = [0, 1, 2, 1, 0, 3, 1, 2, 1, 1, 0, 2, 3, 1, 2, 0, 1, 2, 1, 3, 1, 0, 2, 2, 1, 1, 3, 0, 2, 1, 2, 1, 1, 2, 0, 3]
const ticketDay = (i: number) => -ticketGaps.slice(0, i + 1).reduce((sum, gap) => sum + gap, 0)
export const tickets: Ticket[] = Array.from({ length: 36 }, (_, i) => {
  const company = companies[i % 24]
  const contact = contacts[(i % 24) * 2]
  const status = (["open", "pending", "resolved", "closed", "open", "resolved", "closed", "pending", "resolved"] as const)[i % 9]
  const day = i === 4 ? 0 : ticketDay(i)
  const createdAt = i === 4 ? onDay(day, 13, 47) : onDay(day, 7, i * 9 % 60)
  const assigneeId = i % 7 === 6 ? undefined : memberId([3, 7, 11, 16][i % 4])
  const responded = i === 0 || status !== "open" || i % 3 === 0
  const firstResponseAt = responded ? onDay(day, 8 + i % 7, i * 11 % 60) : undefined
  const resolvedAt = status === "closed" || status === "resolved" ? onDay(day + 1, 10) : undefined
  const subject = subjects[i % subjects.length]
  return {
    id: recordId("ticket", i), number: 1042 - i, subject, companyId: company.id, contactId: contact.id, assigneeId, status,
    priority: (["high", "normal", "low", "normal", "urgent"] as const)[i % 5],
    channel: (["email", "chat", "web", "email"] as const)[i % 4],
    createdAt, updatedAt: i === 0 ? onDay(0, 13, 38) : resolvedAt ?? firstResponseAt ?? createdAt, firstResponseAt, resolvedAt,
    slaDueAt: i === 4 ? onDay(day, 15, 15) : onDay(day, 14, 30),
    csat: resolvedAt && i % 4 !== 3 ? [5, 4, 5, 3][i % 4] : undefined,
    tags: [(["Scheduling", "Reminders", "Accounts", "Imports", "Billing", "Intake"] as const)[i % 6]],
    messages: [
      { id: `ticket-${i}-msg-1`, authorId: contact.id, body: i === 0 ? "A few visits moved by one hour after we connected the front desk calendar. Could you help us confirm the timezone?" : `Our front desk raised this today: ${subject.toLowerCase()}. Could you point us in the right direction?`, at: createdAt, internal: false, attachments: [] },
      ...(firstResponseAt ? [{ id: `ticket-${i}-msg-2`, authorId: assigneeId ?? memberId(3), body: i === 0 ? "I’m comparing the clinic timezone with the shared calendar. Could you send the time shown on the confirmation email?" : "Thanks for the details. I’ll check the workspace and get back to you with the next step.", at: firstResponseAt, internal: false, attachments: [] }] : []),
      ...(i === 0 ? [{ id: "ticket-0-msg-3", authorId: contact.id, body: "The confirmation says 10:30 a.m. I’ve attached the calendar screenshot with names removed.", at: onDay(0, 13, 38), internal: false, attachments: [{ id: "attachment-001", name: "calendar-redacted.png", type: "image/png", size: 184_032 }] }] : []),
    ],
  }
})
