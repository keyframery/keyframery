import { companies, contacts } from "./crm"
import { iso, onDay, recordId, type Attachment, type Iso } from "./shared"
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

type Scenario = {
  subject: string
  request: string
  context: string
  reply: string
  followUp: string
  resolution: string
  waiting?: string
}

const scenarios: Scenario[] = [
  {
    subject: "Times shifted after calendar sync",
    request: "Three Monday visits moved an hour when we connected the reception calendar. The confirmation emails still have the original times. Which calendar should we trust?",
    context: "This only happened to visits that were already booked before we connected Outlook.",
    reply: "I’m checking the calendar’s timezone against the clinic’s. What time does the confirmation show for the first visit that moved?",
    followUp: "The confirmation says 10:30 a.m. The calendar shows 9:30 a.m. for the same visit.",
    resolution: "The feed was using Central time. I updated its timezone and the Monday visits now match their confirmations.",
  },
  {
    subject: "Reminder not sent for recurring visit",
    request: "The first Tuesday follow-up got its usual text reminder, but the next two in the series show nothing under Messages. Can you check if the repeats are using the same reminder rule?",
    context: "I can reproduce it on a new test series, so it doesn’t look specific to one patient.",
    reply: "Those two visits were created before reminders were switched on for follow-ups. Their notification settings stayed with the original series. If you edit the series and save it again, the new settings will apply to future visits.",
    waiting: "The second visit is tomorrow morning. Is there a way to check whether its reminder is queued?",
    followUp: "If we save the series again, will that replace the reminders on visits already booked? We need them to go out the night before.",
    resolution: "The next two reminders are now queued for the evening before each appointment. The previous appointment was left as it was.",
  },
  {
    subject: "Invite a second location",
    request: "Our new front desk lead manages River Street. Can I invite her to that calendar without giving her access to our main clinic?",
    context: "I can already see River Street under Locations. It’s just missing from the invitation screen.",
    reply: "Yes. On the invitation, choose Location manager and clear the default workspace-wide access before selecting River Street.",
    followUp: "Found it. She can see River Street now. Could you double-check that reports from the main clinic stay private too?",
    resolution: "Her reports are scoped to River Street too. I checked the invitation and the location assignment is correct.",
  },
  {
    subject: "Import stopped midway",
    request: "I uploaded 86 appointment types from our old system. The import says 41 were added and then stopped. What’s the safest way to retry without making duplicates?",
    context: "The last successful row is the first one without a duration. The entries below it are still missing.",
    reply: "The file stops at row 42 because that row has no duration. Export the rejected rows, fill in that field and upload only that file. The 41 accepted rows are already saved.",
    followUp: "I filled in two blank durations and uploaded the rejected rows. The totals look right now. Could you confirm you see 86 on your side?",
    resolution: "I count 86 appointment types and no duplicate IDs. You can delete the old import file.",
  },
  {
    subject: "Extra seats on the latest invoice",
    request: "Our latest invoice includes two extra seats. We removed both locum accounts before the renewal. Can you tell me which dates those seats were billed for?",
    context: "The invoice calls the item ‘Additional seats’. Finance needs the service dates to reconcile it.",
    reply: "That line covers the final week of the previous billing cycle, when both accounts were still active. The new subscription line uses your current seat count.",
    waiting: "I can send the invoice and the two removal entries from our audit log if that helps.",
    followUp: "The audit log shows both removals on the same day. Could you confirm whether that day was included in the charge?",
    resolution: "Yes, the removal day was included. I added the start and end dates to the receipt for your finance team.",
  },
  {
    subject: "Add intake link to confirmation",
    request: "We text every new patient an intake link after they book. Can we put it in the booking confirmation so reception doesn’t have to send it separately?",
    context: "Returning patients use a shorter form, so we only want this on new-patient visits.",
    reply: "Edit the confirmation for the New patient visit type and add the Intake form link. That link will use the form attached to the appointment type.",
    followUp: "The link opens the right form in a test booking. Will rescheduling send it again if the patient has already submitted it?",
    resolution: "Completed intake stays attached when a visit is moved. The reschedule confirmation will omit the link once the form is complete.",
  },
  {
    subject: "Shared clinic room is double-booked",
    request: "Physio and podiatry both booked room 2 at 11 on Thursday. The clinicians are on separate calendars, but neither booking warned us the room was in use.",
    context: "It only happens when someone books from the public page. Our reception bookings catch the conflict.",
    reply: "Room 2 is marked optional on the public podiatry visit type. Set it to Required there and the booking page will check the room before offering a time.",
    followUp: "I changed the podiatry setting and tested 11 a.m. on Thursday. It disappeared from the page. Can we keep both past visits on record?",
    resolution: "Yes. I kept both visits on your calendar. The room availability check applies to new bookings.",
  },
  {
    subject: "Export appointment history",
    request: "Our office manager needs last quarter’s appointment counts for an audit. Can we export the visits without including patient names or contact details?",
    context: "A breakdown by clinic, visit type and status is enough. We don’t need individual appointment times.",
    reply: "In Reports, choose Appointment totals and export the summary. It groups by clinic and visit type and leaves out patient details.",
    waiting: "Could the export cover canceled visits too? They need a separate total for the audit.",
    followUp: "I ran the summary export. Its preview covers the visits that happened, but we need cancellations for the audit as well.",
    resolution: "Include Canceled under Status before downloading. I checked the export preview and the canceled totals are now listed separately.",
  },
  {
    subject: "Change appointment status from mobile",
    request: "Our nurses check arrivals in from their phones. On the mobile schedule I can open an appointment, but I don’t see anywhere to mark the patient as checked in.",
    context: "The button is there when I sign in with the reception account on the same phone.",
    reply: "The clinician role on your workspace can view the schedule but can’t change visit status. A workspace owner can grant Update appointments in Settings.",
    followUp: "Our owner enabled that for the nursing role. I can check in a test visit now. Can the rest of the team still view it immediately?",
    resolution: "Yes. The status now syncs to the reception schedule as soon as the mobile change is saved.",
  },
  {
    subject: "Bookings past the closing time",
    request: "We close at 5 on Fridays, but the online form offered a 4:45 slot for a 30-minute consult. We need the visit to finish before we close.",
    context: "It’s only the Friday evening block. The same visit type behaves correctly on Wednesdays.",
    reply: "The Friday block has an override that lets appointments finish after closing. Turn that off in Friday’s booking hours and the last slot will move back.",
    followUp: "The last start time is now 4:30, as expected. We have one visit already booked at 4:45. Can we keep it as an exception?",
    resolution: "Yes. The change only applies to availability. The existing 4:45 booking will stay confirmed unless you move it.",
  },
  {
    subject: "Move a care team to a new timezone",
    request: "Our telehealth group is moving from Pacific to Mountain time next month. How do we change the team calendar without moving the visits people have already booked?",
    context: "We want the new office hours to be 8 to 4 Mountain. Existing confirmations should still show the times patients chose.",
    reply: "Change the location’s timezone first, then enter the new office hours. Existing visits keep their scheduled instant. New availability follows the new hours.",
    waiting: "Friday is our last day on Pacific time. When should we make the change so Monday opens at 8 a.m. Mountain?",
    followUp: "The test visit stayed at the same time in the patient view. I’m planning to move the live calendar after Friday’s last visit.",
    resolution: "The live calendar now opens at 8 a.m. Mountain. I verified that Friday’s existing visits retained their original times.",
  },
  {
    subject: "Select a default visit length",
    request: "We changed new-patient assessments from 45 to 60 minutes. The public link uses an hour now, but the reception calendar still starts with 45 minutes when we add one.",
    context: "The issue is with the New assessment shortcut. The normal appointment menu uses 60 minutes.",
    reply: "That shortcut was created with its own duration. Edit the calendar shortcut and choose Use visit type duration to keep it in sync.",
    followUp: "That fixed the shortcut. If we leave the existing 45-minute assessments alone, will they keep the original duration?",
    resolution: "Yes. The change updates future appointments only. The existing assessments still show 45 minutes.",
  },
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
  const conversation = scenarios[i % scenarios.length]
  const followUpAt = i === 0 ? onDay(day, 13, 38) : iso(Date.parse(firstResponseAt ?? createdAt) + (firstResponseAt ? 46 : 10) * 60_000)
  const message = (index: number, authorId: string, body: string, at: Iso, attachments: Attachment[] = []): TicketMessage => ({
    id: `ticket-${i}-msg-${index}`, authorId, body, at, internal: false, attachments,
  })
  const agentId = assigneeId ?? memberId(3)
  const update = firstResponseAt ? conversation.followUp : conversation.waiting ?? "Is there anything else you need from us to check this?"
  const messages = [
    message(1, contact.id, conversation.request, createdAt),
    firstResponseAt
      ? message(2, agentId, conversation.reply, firstResponseAt)
      : i === 4
        ? { ...message(2, agentId, "Pull the seat removals from the audit log and check the billing cutoff before replying.", onDay(0, 13, 51)), internal: true }
        : message(2, contact.id, conversation.context, iso(Date.parse(createdAt) + 4 * 60_000)),
    message(3, contact.id, update + (i === 0 ? " I attached a redacted screenshot." : ""), followUpAt, i === 0
      ? [{ id: "attachment-001", name: "calendar-redacted.png", type: "image/png", size: 184_032 }] : []),
    ...(resolvedAt ? [message(4, agentId, conversation.resolution, resolvedAt)] : []),
  ]
  return {
    id: recordId("ticket", i), number: 1042 - i, subject: conversation.subject, companyId: company.id, contactId: contact.id, assigneeId, status,
    priority: (["high", "normal", "low", "normal", "urgent"] as const)[i % 5],
    channel: (["email", "chat", "web", "email"] as const)[i % 4],
    createdAt, updatedAt: resolvedAt ?? followUpAt, firstResponseAt, resolvedAt,
    slaDueAt: i === 4 ? onDay(day, 15, 15) : onDay(day, 14, 30),
    csat: resolvedAt && i % 4 !== 3 ? [5, 4, 5, 3][i % 4] : undefined,
    tags: [(["Scheduling", "Reminders", "Accounts", "Imports", "Billing", "Intake"] as const)[i % 6]],
    messages,
  }
})
