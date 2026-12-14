import { contacts } from "./crm"
import { onDay, recordId, type Attachment, type ChecklistItem, type Comment, type Iso } from "./shared"
import { demoMember, memberId, team } from "./workspace"

export type MailFolderId = "inbox" | "starred" | "sent" | "drafts" | "archive" | "spam" | "trash"
export type MailFolder = { id: MailFolderId; name: string }
export type MailLabel = { id: string; name: string; color: string }
export type MailMessage = {
  id: string
  from: string
  to: string[]
  cc: string[]
  bcc: string[]
  at: Iso
  body: string
  attachments: Attachment[]
}
export type MailThread = {
  id: string
  subject: string
  participants: string[]
  folder: Exclude<MailFolderId, "starred">
  labelIds: string[]
  starred: boolean
  unread: boolean
  updatedAt: Iso
  messages: MailMessage[]
}

export const mailFolders: MailFolder[] = [
  { id: "inbox", name: "Inbox" }, { id: "starred", name: "Starred" },
  { id: "sent", name: "Sent" }, { id: "drafts", name: "Drafts" },
  { id: "archive", name: "Archive" }, { id: "spam", name: "Spam" }, { id: "trash", name: "Trash" },
]
export const mailLabels: MailLabel[] = [
  { id: "label-onboarding", name: "Onboarding", color: "var(--chart-1)" },
  { id: "label-renewals", name: "Renewals", color: "var(--chart-2)" },
  { id: "label-billing", name: "Billing", color: "var(--chart-3)" },
  { id: "label-internal", name: "Internal", color: "var(--chart-4)" },
]

const subjects = [
  "Northgate availability", "December renewal figures", "Onboarding checklist for Cedarview",
  "Intake form review", "Receipt for the November invoice", "Pilot locations and launch dates",
  "Waitlist copy for the pilot", "Access for our new receptionist", "Scheduling guidance for holiday hours",
  "Notes from the product sync", "Follow-up on last week’s call", "Test appointments for the intake flow",
]
/* One body per subject, so the inbox reads like real mail rather than one sentence with the subject swapped in. */
const bodies = [
  "<p>Northgate can host the walkthrough on Tuesday or Thursday morning. Their lead receptionist is out on Friday, so we’d rather avoid it.</p>",
  "<p>The renewal sheet is attached to the deal. Seats stay at 24, and the second location adds six more from January.</p><p>Let me know if the yearly price works before I send the order form.</p>",
  "<p>Cedarview finished steps one to four. Still open: importing their recurring visits and setting reminder times for the evening clinic.</p>",
  "<p>I went through the intake form. Two questions ask for the same insurance details, and the consent box sits below the submit button on phones.</p>",
  "<p>The November invoice is paid. The receipt is in the billing history, and a copy went to the finance inbox.</p>",
  "<p>We’re down to three pilot locations: Cedarview, Birchline and Stonewill. Birchline wants to start on the 14th; the other two on the 21st.</p>",
  "<p>Here’s a shorter waitlist message: “A spot opened at 3:30 today. Reply YES within 30 minutes to take it.” It fits in one text.</p>",
  "<p>Our new receptionist starts Monday. Could you add her with front desk access only? She shouldn’t see billing.</p>",
  "<p>Most clinics close on the 24th and 31st at noon. Should we block those afternoons for everyone, or let each location set its own hours?</p>",
  "<p>From today’s sync: calendar sync ships Wednesday, the reminder template editor slips a week, and mobile check-in is in testing.</p>",
  "<p>Thanks for the call last week. As promised, the import guide and the sample CSV are in the shared folder.</p>",
  "<p>I booked five test appointments for tomorrow between 9 and 11. Each one walks through a different intake path.</p>",
]
const replies = [
  "<p>Thanks. I’ll compare that with our rollout calendar and confirm this afternoon.</p>",
  "<p>Got it. I’ll check with the team and send the updated numbers tomorrow morning.</p>",
  "<p>That works for us. I’ve added it to the shared calendar and invited your front desk lead.</p>",
  "<p>Thanks for the detail. I’ve opened a ticket so support can look at it today.</p>",
  "<p>Perfect, that answers it. I’ll mark this one done on our side.</p>",
  "<p>Good catch. Let’s cover it on Thursday’s check-in rather than over email.</p>",
  "<p>Thanks. Sending this on to billing, they’ll reply within the day.</p>",
  "<p>Noted. I’ll hold the slot until Friday in case anything changes.</p>",
]
export const mailThreads: MailThread[] = Array.from({ length: 36 }, (_, i) => {
  const sender = i === 0 ? contacts[8] : contacts[(i * 5) % contacts.length]
  const folder = (["inbox", "inbox", "sent", "drafts", "archive", "inbox", "trash", "spam", "inbox"] as const)[i % 9]
  const at = onDay(-Math.floor(i / 4), 12 - i % 4)
  const incoming = folder !== "sent" && folder !== "drafts"
  return {
    id: recordId("mail", i), subject: subjects[i % subjects.length], participants: [sender.email, demoMember.email],
    folder, labelIds: i % 3 === 0 ? [mailLabels[i % 4].id] : [], starred: i % 7 === 0, unread: incoming && folder === "inbox" && i < 16,
    updatedAt: at,
    messages: [
      { id: `mail-${i + 1}-message-1`, from: incoming ? sender.email : demoMember.email, to: [incoming ? demoMember.email : sender.email], cc: [], bcc: [], at: incoming && i % 5 === 0 ? onDay(-Math.floor(i / 4) - 1, 15) : at, body: i === 0 ? "<p>Hi Maya,</p><p>Our front desk can make Wednesday after 11 or Thursday before 2 for the pilot walkthrough. Could you let us know what works on your end?</p><p>Thanks,<br>Elsie</p>" : `<p>Hi ${incoming ? "Maya" : sender.name.split(" ")[0]},</p>${bodies[i % bodies.length]}<p>Thanks,<br>${incoming ? sender.name.split(" ")[0] : "Maya"}</p>`, attachments: i % 6 === 2 ? [{ id: `mail-file-${i}`, name: "Pilot schedule.csv", type: "text/csv", size: 2_418, url: "data:text/csv,Clinic%2CTime%0ACedarview%2C11%3A30" }] : [] },
      ...(incoming && i % 5 === 0 ? [{ id: `mail-${i + 1}-message-2`, from: demoMember.email, to: [sender.email], cc: [], bcc: [], at, body: replies[Math.floor(i / 5) % replies.length], attachments: [] }] : []),
    ],
  }
})

// Another teammate's mailbox. Each person sees only their own mail, so this never shows for the demo account.
mailThreads.push(...[0, 1].map((i): MailThread => {
  const owner = team[3]
  const sender = contacts[(i * 7 + 2) % contacts.length]
  const at = onDay(-i, 10)
  return {
    id: `mail-other-${i + 1}`, subject: i ? "Contract questions for Birchline" : "Training slots for next week", participants: [sender.email, owner.email],
    folder: "inbox", labelIds: [], starred: false, unread: true, updatedAt: at,
    messages: [{ id: `mail-other-${i + 1}-message-1`, from: sender.email, to: [owner.email], cc: [], bcc: [], at, body: `<p>Hi ${owner.name.split(" ")[0]},</p><p>Could you send the times that still work for our team?</p>`, attachments: [] }],
  }
}))

export type ChatReaction = { emoji: string; memberIds: string[] }
export type ChatMessage = {
  id: string
  authorId: string
  body: string
  at: Iso
  editedAt?: Iso
  replyToId?: string
  replyToDeleted?: boolean
  attachments: Attachment[]
  reactions: ChatReaction[]
}
export type Conversation = {
  id: string
  name: string
  memberIds: string[]
  messages: ChatMessage[]
  unread: number
  lastReadAt?: Iso
}
export type Channel = Conversation & { description: string; private: boolean; createdAt: Iso }
export type DirectMessage = Conversation

const channelRows: [string, string, string[]][] = [
  ["general", "Workspace news and coordination", [
    "December team notes are in the shared folder. Please flag any clinic closures before we send the schedule.",
    "Cedarview and Northgate confirmed their holiday hours this morning.",
    "I’ve attached the current hours. I’ll share the final version with Support after tomorrow’s check-in.",
  ]],
  ["clinic-success", "Rollouts, onboarding and clinic questions", ["Cedarview started the intake pilot this morning.", "Can we check their confirmation email before we share the link?", "I’ve put that on today’s rollout checklist."]],
  ["product", "Product decisions and release updates", ["The booking form is ready for the accessibility pass.", "I’ll check the focus order on mobile today.", "The screen reader labels are in the current draft."]],
  ["sales", "Pipeline and account handoffs", ["Havenridge confirmed the December renewal meeting.", "Great. I’ll send the revised rollout summary before lunch.", "Please add a note on the deal after the call."]],
  ["support", "Support escalations and saved replies", ["Birchline sent their latest calendar screenshot.", "The clinic calendar was set to a different timezone.", "I’ll add the fix to the help article."]],
  ["engineering", "Engineering coordination", ["The recurring appointment fix passed the staging checks.", "We can include it in the next pilot deploy.", "Please link the release note in this thread."]],
  ["design", "Design reviews and working files", ["I shared the empty calendar designs.", "The updated reminder settings feel clear on narrow screens.", "I’ll add the Arabic sample to the review."]],
]

function conversationMessages(key: string, memberIds: string[], lines: string[]): ChatMessage[] {
  return lines.map((body, i) => ({
    id: `${key}-message-${i + 1}`, authorId: memberIds[i % memberIds.length], body, at: onDay(i === 0 ? -1 : 0, 9 + i, i * 13 % 60),
    attachments: [], reactions: i === 0 && memberIds.length > 1 ? [{ emoji: "👍", memberIds: [memberIds[1]] }] : [],
  }))
}

export const channels: Channel[] = channelRows.map(([name, description, lines], i) => {
  const id = recordId("channel", i)
  const memberIds = i === 0 ? team.slice(0, 22).map((person) => person.id) : [demoMember.id, memberId(i + 1), memberId(i + 4), memberId(i + 9)]
  const messages = conversationMessages(id, memberIds, lines)
  if (name === "general") {
    const csv = "Clinic,Holiday hours\nCedarview,9 am to noon\nNorthgate,Closed"
    messages[2].attachments = [{ id: "chat-hours", name: "Holiday hours.csv", type: "text/csv", size: csv.length, url: `data:text/csv,${encodeURIComponent(csv)}` }]
    messages.push(
      { id: "general-reply-1", authorId: memberId(3), body: "Birchline will confirm with their front desk tomorrow.", at: onDay(0, 11, 45), attachments: [], reactions: [], replyToId: messages[0].id },
      { id: "general-reply-2", authorId: demoMember.id, body: "Thanks. Let’s give them until noon before we send the schedule.", at: onDay(0, 12, 10), attachments: [], reactions: [], replyToId: messages[0].id },
    )
  }
  return { id, name, description, memberIds, messages, unread: i < 3 ? i + 1 : 0, private: i === 3, createdAt: onDay(-210 + i) }
})

// A private channel the demo account is not in: only its members ever see it.
channels.push({
  id: "channel-leadership", name: "leadership", description: "Planning and hiring decisions", private: true, createdAt: onDay(-120), unread: 2,
  memberIds: [memberId(1), memberId(2), memberId(5)],
  messages: conversationMessages("channel-leadership", [memberId(1), memberId(2), memberId(5)], ["The Q1 hiring plan is ready for review.", "I’ll add the support headcount before Friday.", "Thanks. Let’s settle it at Monday’s planning meeting."]),
})

const directMessageLines = [
  ["Do you have a few minutes to check the Havenridge renewal notes?", "Yes. I’ll take a look after the clinic call.", "Thanks. Their questions about adding a second site are on the last page."],
  ["Northgate asked us to run the training on Wednesday.", "I’m free after the intake pilot check-in.", "Wednesday at 11:30 works for their front desk. I’ll update the invite."],
  ["I posted the mobile calendar designs for review.", "I’ll check the empty state and how the date picker wraps.", "The Arabic sample is on the last frame."],
  ["The week view fix is ready for the next pilot.", "Can it go to Birchline first?", "Yes. I’ll keep it limited to their workspace until they confirm."],
  ["The Cedarview handoff is ready.", "I’ll add the clinic manager to tomorrow’s check-in.", "Thank you. Their reception team has already tested the booking link."],
  ["Birchline confirmed that the timezone fix worked.", "Can you add those steps to the help article?", "I’ll write them up with the screenshots they sent."],
  ["I’ve moved the reminder copy review to Thursday.", "That gives us time to hear back from Cedarview.", "Agreed. I’ll bring their feedback to the review."],
]

export const directMessages: DirectMessage[] = [2, 3, 4, 5, 7, 11, 17].map((personIndex, i) => {
  const person = team[personIndex]
  const id = recordId("dm", i)
  const memberIds = [person.id, demoMember.id]
  return { id, name: person.name, memberIds, messages: conversationMessages(id, memberIds, directMessageLines[i]), unread: i === 0 ? 1 : 0 }
})

export type Calendar = { id: string; name: string; color: string; ownerId?: string; visible: boolean }
export type CalendarEvent = {
  id: string
  calendarId: string
  title: string
  start: Iso
  end: Iso
  allDay: boolean
  attendeeIds: string[]
  location?: string
  description: string
  companyId?: string
  createdBy: string
}
export const calendars: Calendar[] = [
  { id: "calendar-personal", name: "Personal", color: "var(--chart-1)", ownerId: demoMember.id, visible: true },
  { id: "calendar-team", name: "Larkspur team", color: "var(--chart-2)", visible: true },
  { id: "calendar-clinics", name: "Clinic calls", color: "var(--chart-4)", visible: true },
]

const eventTitles = ["Clinic onboarding sync", "December pipeline review", "Product planning", "Northgate pilot walkthrough", "Front desk feedback", "Intake test session", "Havenridge renewal call", "Release review", "Support handoff", "Clinic operations office hours"]
export const events: CalendarEvent[] = Array.from({ length: 40 }, (_, i) => {
  const day = i < 3 ? 0 : (Math.floor(i / 3) % 2 ? -1 : 1) * Math.floor(i / 3)
  const hour = i < 3 ? 15 + i : 14 + (i * 7) % 8
  return {
    id: recordId("event", i), calendarId: calendars[i % calendars.length].id, title: eventTitles[i % eventTitles.length],
    start: onDay(day, hour), end: onDay(day, hour, i % 2 ? 45 : 30), allDay: false,
    attendeeIds: [demoMember.id, memberId(2 + i % 18), memberId(3 + i % 15)],
    location: i % 4 === 0 ? "Larkspur meeting room" : "Video call",
    description: "Review open questions and share the next steps with the team.",
    companyId: i % 3 === 2 ? recordId("company", i % 20) : undefined, createdBy: demoMember.id,
  }
})

export type TaskStatus = "backlog" | "todo" | "in-progress" | "review" | "done"
export type BoardColumn = { id: TaskStatus; title: string; color: string }
export type Board = { id: string; title: string; projectId?: string; columns: BoardColumn[]; createdAt: Iso }
export type Project = {
  id: string
  name: string
  description: string
  status: "planning" | "active" | "on-hold" | "complete"
  color: string
  leadId: string
  memberIds: string[]
  startAt: Iso
  dueAt: Iso
  createdAt: Iso
}
export type Task = {
  id: string
  title: string
  description: string
  boardId: string
  projectId?: string
  companyId?: string
  contactId?: string
  status: TaskStatus
  priority: "low" | "normal" | "high" | "urgent"
  position: number
  assigneeIds: string[]
  labels: string[]
  checklist: ChecklistItem[]
  comments: Comment[]
  attachments: Attachment[]
  createdAt: Iso
  dueAt?: Iso
  completedAt?: Iso
}

const projectRows: [Project["name"], Project["description"], Project["status"]][] = [
  ["Clinic onboarding", "Move new practices from signed agreement to their first appointment.", "active"],
  ["Intake redesign", "Simplify the appointment intake flow and improve accessibility.", "active"],
  ["Calendar reliability", "Make calendar sync easier to understand and recover.", "active"],
  ["December release", "Prepare and ship the December update to pilot clinics.", "planning"],
  ["Care network rollout", "Set up consistent scheduling across locations.", "on-hold"],
  ["Help center refresh", "Write and verify the most requested support guidance.", "complete"],
]
export const projects: Project[] = projectRows.map(([name, description, status], i) => ({
  id: recordId("project", i), name, description, status, color: `var(--chart-${i % 5 + 1})`,
  leadId: memberId(i + 2), memberIds: [demoMember.id, memberId(i + 2), memberId(i + 4), memberId(i + 9)],
  startAt: onDay(-30 - i * 3), dueAt: onDay(i === 5 ? -4 : 4 + i * 5), createdAt: onDay(-34 - i * 3),
}))
export const boardColumns: BoardColumn[] = [
  { id: "backlog", title: "Backlog", color: "var(--muted-foreground)" },
  { id: "todo", title: "To do", color: "var(--chart-4)" },
  { id: "in-progress", title: "In progress", color: "var(--chart-2)" },
  { id: "review", title: "In review", color: "var(--chart-3)" },
  { id: "done", title: "Done", color: "var(--chart-1)" },
]
export const boards: Board[] = projects.map((project, i) => ({ id: recordId("board", i), title: project.name, projectId: project.id, columns: boardColumns, createdAt: project.createdAt }))

const taskTitles = [
  "Review the clinic onboarding guide", "Confirm kickoff attendees", "Update the holiday hours template",
  "Check appointment reminder wording", "Send the rollout summary", "Tag the import template",
  "Test split-shift calendar sync", "Collect front desk feedback", "Verify mobile booking labels",
  "Prepare release notes", "Review workspace permissions", "Check trial account activity",
  "Create the remaining invoice drafts", "Verify the sample intake form", "Map provider schedules for the pilot",
  "Book the go-live check-in", "Draft the welcome email for staff", "Import last quarter’s appointment history",
  "Set default reminder times", "Record the booking walkthrough", "Audit no-show rules",
  "Confirm room resources", "Write the waitlist help article", "Fix duplicate patient alerts",
  "Rename the intake questions", "Add the consent checkbox", "Test the intake form on tablets",
  "Shorten the insurance step", "Translate intake labels into Spanish", "Review intake accessibility notes",
  "Measure form completion time", "Publish the new intake flow", "Reproduce the sync delay report",
  "Add retry logging to calendar sync", "Check the daylight saving shift", "Compare sync results across time zones",
  "Document the reconnect steps", "Alert on failed sync jobs", "Close the oldest sync tickets",
  "Freeze the December scope", "Run the regression checklist", "Approve the release banner copy",
  "Schedule the release announcement", "Brief support on the release", "Update the changelog page",
  "List the locations for each network", "Agree the shared booking rules", "Set up network-level reporting",
  "Pause the network invite emails", "Confirm the regional admin contacts", "Plan the network training sessions",
  "Collect location opening hours", "Archive outdated help articles", "Rewrite the cancellation policy guide",
  "Add screenshots to the reminders guide", "Review search terms with no results", "Tag articles by clinic role",
  "Retire the legacy FAQ page", "Ask support for top questions", "Check links in the setup guide",
  "Publish the refreshed help center", "Share the help center update",
]
export const tasks: Task[] = Array.from({ length: 62 }, (_, i) => {
  const board = boards[i < 7 ? 0 : i % boards.length]
  const status = i === 0 ? "in-progress" : board.projectId === projects[5].id ? "done" : boardColumns[i % boardColumns.length].id
  return {
    id: recordId("task", i), title: taskTitles[i], description: i === 0 ? "Check the clinic-facing copy and confirm the existing calendar screenshots match the current workflow." : "Review with the project lead before sharing the update.",
    boardId: board.id, projectId: board.projectId, companyId: i % 3 === 0 ? recordId("company", i % 23) : undefined,
    contactId: i % 3 === 0 ? contacts[i % 23 * 2].id : undefined, status, position: i * 100,
    priority: (["normal", "high", "normal", "low", "urgent"] as const)[i % 5],
    assigneeIds: i < 6 ? [demoMember.id, memberId(2 + (i % 6))] : [memberId(i % 21)],
    labels: [["Operations", "Customer", "Product", "Release"][i % 4]],
    checklist: i % 3 === 0 ? [{ id: `check-${i}-1`, title: "Confirm details with the practice manager", done: true }, { id: `check-${i}-2`, title: "Share the update with the team", done: status === "done" }] : [],
    comments: i % 7 === 0 ? [{ id: `task-${i}-comment-1`, authorId: memberId(4), body: "The latest copy is in the shared guide. Please review the intake section first.", at: onDay(-1, 15) }] : [],
    attachments: [], createdAt: onDay(-24 - i % 10), dueAt: onDay(i < 4 ? i - 1 : (i * 3 % 21) - 8),
    completedAt: status === "done" ? onDay(-1 - i % 15) : undefined,
  }
})

export type FileShare = { memberId: string; access: "view" | "edit" }
export type Folder = { id: string; name: string; parentId?: string; ownerId: string; projectId?: string; createdAt: Iso }
export type WorkspaceFile = {
  id: string
  name: string
  type: string
  size: number
  folderId?: string
  projectId?: string
  ownerId: string
  createdAt: Iso
  updatedAt: Iso
  sharedWith: FileShare[]
  /** An external URL or an object URL owned by the app's upload flow. */
  url?: string
}
export const folders: Folder[] = projects.map((project, i) => ({
  id: recordId("folder", i), name: project.name, ownerId: project.leadId, projectId: project.id, createdAt: project.createdAt,
}))
folders.push({ id: recordId("folder", folders.length), name: "Templates", parentId: folders[0].id, ownerId: demoMember.id, projectId: projects[0].id, createdAt: onDay(-25) })

const fileRows: [string, string, number, string?][] = [
  ["Clinic rollout checklist.txt", "text/plain", 257, "data:text/plain,Clinic%20rollout%20checklist%0A1.%20Confirm%20timezone%0A2.%20Invite%20the%20front%20desk%20team%0A3.%20Book%20a%20test%20appointment%0A4.%20Verify%20the%20reminder%0A5.%20Open%20online%20booking"],
  ["Import template.csv", "text/csv", 1_845, "data:text/csv,Name%2CEmail%2CRole%0AAvery%20Morgan%2Cavery%40larkspur.example%2Cviewer"],
  ["Calendar audit.txt", "text/plain", 182, "data:text/plain,Calendar%20audit%0AConfirm%20the%20practice%20and%20resource%20timezones%20before%20import."],
  ["December release walkthrough.mp4", "video/mp4", 39_212_953],
  ["Care network agreement.pdf", "application/pdf", 841_370],
  ["Clinic support guide.pdf", "application/pdf", 461_741],
  ["Appointment steps.png", "image/png", 287_134],
  ["Clinic launch notes.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 68_490],
  ["Front desk interview.mp4", "video/mp4", 17_302_177],
  ["Pilot contacts.csv", "text/csv", 18_435, "data:text/csv,Name%2CEmail%0AElsie%20Tran%2Celsie%40northgate.example"],
  ["Brand assets.zip", "application/zip", 3_614_209],
  ["Clinic operations guide.pdf", "application/pdf", 2_620_540],
]
export const files: WorkspaceFile[] = Array.from({ length: 36 }, (_, i) => {
  const [name, type, size, url] = fileRows[i % fileRows.length]
  const folder = folders[i % folders.length]
  const fileName = i < fileRows.length ? name : name.replace(/(\.[^.]+)$/, i < fileRows.length * 2 ? " – draft$1" : " – archive$1")
  return {
    id: recordId("file", i), name: fileName, type, size: size + i * 71, url,
    folderId: folder.id, projectId: folder.projectId, ownerId: i % 2 === 0 ? demoMember.id : folder.ownerId,
    createdAt: onDay(-5 - i * 2), updatedAt: onDay(-Math.floor(i / 2), 10, 50 - i),
    sharedWith: i % 3 === 0 ? [{ memberId: memberId(4), access: "edit" }, { memberId: memberId(7), access: "view" }] : [],
  }
})

export type Note = { id: string; title: string; body: string; authorId: string; projectId?: string; contactId?: string; pinned: boolean; tags: string[]; createdAt: Iso; updatedAt: Iso }
export const notes: Note[] = [
  ["Clinic onboarding handoff", "Before kickoff", "Confirm the members who need access, set business hours, and book a test appointment with the clinic manager."],
  ["Intake checklist", "During the pilot", "Capture the number of saved appointment requests and any fields the front desk needed to correct."],
  ["Calendar sync FAQ", "When calendars disagree", "Check the timezone on the clinic, the resource and the appointment. A resource can inherit the workspace timezone."],
  ["December release review", "Pilot feedback", "Ask each clinic whether the reminder copy is clear and whether cancellation links follow their current policy."],
  ["Havenridge renewal notes", "Decision review", "Darcy wants the final usage report by Tuesday. Include the location breakdown and the latest support response times."],
  ["Office hours follow-up", "Next session", "Cover setting holiday hours, copying weekly booking windows, and reviewing staff invites."],
  ["Customer support handoff", "Escalation details", "Share the affected calendar, expected start time and the most recent sync attempt."],
].map(([title, heading, body], i) => ({
  id: recordId("note", i), title, body: `<h2>${heading}</h2><p>${body}</p>`, authorId: memberId(i),
  projectId: projects[i % projects.length].id, contactId: i === 4 ? contacts[4].id : undefined, pinned: i < 2,
  tags: [i === 4 ? "Sales" : "Operations"], createdAt: onDay(-11 - i), updatedAt: onDay(-i, 11, 41 - i),
}))
