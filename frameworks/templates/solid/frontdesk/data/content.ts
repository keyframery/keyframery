import { onDay, recordId, type Attachment, type Iso } from "./shared"
import { memberId } from "./workspace"

export type Job = {
  id: string
  title: string
  department: string
  location: string
  type: "Full-time" | "Part-time" | "Contract"
  status: "draft" | "open" | "closed"
  description: string
  hiringManagerId: string
  createdAt: Iso
  updatedAt: Iso
}
export type CandidateStage = "applied" | "screening" | "interview" | "offer" | "hired" | "rejected"
export type Candidate = {
  id: string
  jobId: string
  name: string
  email: string
  stage: CandidateStage
  source: "referral" | "careers" | "direct"
  location: string
  appliedAt: Iso
  updatedAt: Iso
  notes: string
  attachments: Attachment[]
}
export const candidateStages: { id: CandidateStage; name: string }[] = [
  { id: "applied", name: "Applied" }, { id: "screening", name: "Screening" }, { id: "interview", name: "Interview" },
  { id: "offer", name: "Offer" }, { id: "hired", name: "Hired" }, { id: "rejected", name: "Rejected" },
]

const jobRows: [string, string, string, Job["type"], Job["status"], string][] = [
  ["Implementation Specialist", "Support", "Remote · US", "Full-time", "open", "Guide new clinics through their first month with Larkspur and help them configure scheduling around the work they already do."],
  ["Product Engineer", "Engineering", "Remote · US", "Full-time", "open", "Build approachable, dependable tooling for scheduling and front desk operations."],
  ["Clinic Partnerships Lead", "Sales", "Portland, ME", "Full-time", "open", "Develop relationships with care networks and help clinic operators plan their rollouts."],
  ["Technical Writer", "Marketing", "Remote · US", "Contract", "draft", "Write guides that help practice managers find clear answers and take their next step."],
  ["Customer Education Associate", "Support", "Boston, MA", "Part-time", "closed", "Prepare practical training for front desk teams."],
]
export const jobs: Job[] = jobRows.map(([title, department, location, type, status, description], i) => ({
  id: recordId("job", i), title, department, location, type, status, description, hiringManagerId: memberId([3, 5, 2, 10, 7][i]),
  createdAt: onDay(-18 - i * 4), updatedAt: onDay(-i),
}))
const candidateNames = ["Elena Wren", "Arun Reed", "June Webb", "Sage Roy", "Mateo Lin", "Anika Hale", "Daria Cook", "Aidan Song", "Remi Shah", "Selene Day", "Nico Ward", "Enya Patel", "Ari Boyd", "Amir Goodwin", "Wren Nguyen", "Blaire Young", "Keiko Hill", "Imani Luis", "Devon Dunn", "Zoe Chase"]
export const candidates: Candidate[] = candidateNames.map((name, i) => ({
  id: recordId("candidate", i), jobId: jobs[i % (i === 19 ? 5 : 3)].id, name,
  email: `${name.toLowerCase().replace(" ", ".")}@example.com`, stage: candidateStages[(i + Math.floor(i / 3)) % candidateStages.length].id,
  source: (["referral", "careers", "direct"] as const)[i % 3], location: ["Portland, ME", "Albany, NY", "Boston, MA"][i % 3],
  appliedAt: onDay(-1 - i * 2 % 20), updatedAt: onDay(-i % 7),
  notes: "Follow up on their experience supporting clinics during a system change.", attachments: [],
}))

export type Post = {
  id: string
  slug: string
  title: string
  excerpt: string
  body: string
  authorId: string
  tags: string[]
  status: "draft" | "scheduled" | "published"
  createdAt: Iso
  updatedAt: Iso
  publishedAt?: Iso
  scheduledAt?: Iso
}
const postRows: [string, string, string, Post["status"]][] = [
  ["december-scheduling-update", "December scheduling update", "This month we’re rolling out better calendar sync for clinics that use split shifts.", "published"],
  ["reduce-front-desk-calls", "Give your front desk fewer callbacks", "Start with the three questions patients call about most. Appointment time, address, and next steps belong in every confirmation.", "published"],
  ["online-intake-pilot", "What we learned from our online intake pilot", "Several clinics reported that shorter intake forms helped patients finish on a phone before they arrived.", "draft"],
  ["holiday-hours", "Set holiday hours before the end of the year", "Review each location’s resources. Keep reminder and cancellation windows aligned with the dates the clinic will be closed.", "scheduled"],
  ["patient-reminders", "Write a clear appointment reminder", "Put the appointment time and location first. Include what to bring and how to reschedule.", "published"],
  ["waitlist-setup", "A checklist for setting up your waitlist", "Choose who will monitor it, which appointments you’ll offer, and what happens if a patient doesn’t respond.", "draft"],
]
export const posts: Post[] = postRows.map(([slug, title, excerpt, status], i) => ({
  id: recordId("post", i), slug, title, excerpt, body: `<p>${excerpt}</p><h2>What to review with your team</h2><p>Add the next steps to your practice handbook and test the flow before updating patient-facing guidance.</p>`,
  authorId: memberId(i % 2 === 0 ? 10 : 1), tags: [i % 2 === 0 ? "Product" : "Practice operations"], status, createdAt: onDay(-4 - i * 3), updatedAt: onDay(-i),
  publishedAt: status === "published" ? onDay(-2 - i * 3) : undefined, scheduledAt: status === "scheduled" ? onDay(6, 10) : undefined,
}))

export type HelpCategory = { id: string; name: string; description: string }
export type HelpArticle = {
  id: string
  slug: string
  title: string
  summary: string
  body: string
  categoryId: string
  authorId: string
  published: boolean
  helpful: number
  unhelpful: number
  /** When the article was first published; the Article structured data leaves datePublished out without it. */
  createdAt?: Iso
  updatedAt: Iso
}
export const helpCategories: HelpCategory[] = [
  { id: "getting-started", name: "Getting started", description: "Set up your first clinic and invite your team." },
  { id: "scheduling", name: "Scheduling", description: "Booking links, calendar sync and appointment reminders." },
  { id: "account-billing", name: "Account and billing", description: "Manage your account, payment details and invoices." },
]
const articleRows: [string, string, string, string][] = [
  ["set-up-your-clinic", "Set up your first clinic", "Choose your clinic timezone and create a calendar for each bookable resource.", "getting-started"],
  ["invite-your-team", "Invite your front desk team", "Add teammates by email and give them the permissions they need.", "getting-started"],
  ["create-a-booking-link", "Create a public booking link", "Choose the location, appointment type, booking window, and confirmation details.", "scheduling"],
  ["connect-a-calendar", "Connect an external calendar", "Keep the availability of your clinic and its scheduling resources in sync.", "scheduling"],
  ["update-reminders", "Update appointment reminders", "Set when reminders go out and what patients should bring to their visit.", "scheduling"],
  ["change-your-plan", "Change your subscription plan", "Compare plans and switch the workspace to the one that fits the team.", "account-billing"],
  ["download-an-invoice", "Download an invoice", "Find each invoice, payment status and due date in billing history.", "account-billing"],
  ["two-step-verification", "Set up two-step verification", "Use an authenticator to add a second step when you sign in.", "account-billing"],
]
const articleGuides: Record<string, { steps: string[]; verify: string }> = {
  "set-up-your-clinic": {
    steps: ["Open Settings → Profile and confirm the workspace name and timezone.", "In Calendar, add a calendar for each location or scheduling resource that needs separate availability.", "Invite the front desk team and check that each staff member can see the calendars they use."],
    verify: "Create a test appointment at opening time and ask a teammate to confirm it displays at the same local time.",
  },
  "invite-your-team": {
    steps: ["Open Settings → Team & members and choose Invite member.", "Enter your teammate’s work email and select the role that matches their job.", "Send the invitation. For several staff members, use Import CSV and review the preview before importing."],
    verify: "The teammate appears as invited in the member list. Confirm they can accept the invitation and see their assigned workspace.",
  },
  "create-a-booking-link": {
    steps: ["Decide which clinic and appointment type should appear on the booking page.", "Set the earliest and latest times a patient can book, and reserve time between visits if your team needs it.", "Review the confirmation instructions and share the booking address with your front desk team first."],
    verify: "Open the link in a private window and check that the clinic, time slots and instructions are correct before sharing it with patients.",
  },
  "connect-a-calendar": {
    steps: ["Open Settings → Connections and select your calendar provider.", "Review and approve the requested access, then choose the calendar used by your front desk.", "Check the timezones in Larkspur and your external calendar before syncing availability."],
    verify: "Add a test appointment in a free slot and check its start and end times in both calendars.",
  },
  "update-reminders": {
    steps: ["List the appointment types that need a reminder and agree how much notice patients need.", "Write the arrival instructions and a way to contact the front desk if the patient needs to reschedule.", "Send a test reminder to a staff member and review how it looks on a phone."],
    verify: "Check the time, clinic address and contact details against the test booking before using the reminder for real appointments.",
  },
  "change-your-plan": {
    steps: ["Open Pricing and compare the seat limits and features with what your team uses.", "Choose monthly or annual billing and select a plan. A workspace with more than ten members needs Growth or Scale.", "In Checkout, review the billing interval and total before confirming the demo order."],
    verify: "Go to Settings → Billing & plans to check the active plan and find the receipt for the demo order.",
  },
  "download-an-invoice": {
    steps: ["Open Settings → Billing & plans.", "Find the transaction in Billing history by date, amount or reference number.", "Choose Download receipt. For customer invoices, go to Billing → Invoices and open the individual invoice."],
    verify: "Check the plan and billing period on the download before sharing it with your finance team.",
  },
  "two-step-verification": {
    steps: ["Open Settings → Security and select Set up under Two-step verification.", "Scan the QR code with your authenticator app.", "Enter the six-digit code shown in your app and confirm setup."],
    verify: "The Security page shows two-step verification as enabled. Keep access to your authenticator before signing out.",
  },
}

export const articles: HelpArticle[] = articleRows.map(([slug, title, summary, categoryId], i) => {
  const { steps, verify } = articleGuides[slug]
  return {
    id: recordId("article", i), slug, title, summary,
    body: `<h2>Steps</h2><ol>${steps.map((step) => `<li>${step}</li>`).join("")}</ol><h2>Check your changes</h2><p>${verify}</p>`,
    categoryId, authorId: memberId(3 + i % 6), published: true, helpful: 23 + i * 11, unhelpful: i % 3, updatedAt: onDay(-i * 2),
  }
})

export type Faq = { id: string; question: string; answer: string; categoryId: string }
export const faqs: Faq[] = [
  { id: "faq-001", question: "Can I use Larkspur for more than one clinic?", answer: "Growth and Scale support multiple clinic locations in the same workspace. You can set each location’s availability separately.", categoryId: "getting-started" },
  { id: "faq-002", question: "Which calendars can I connect?", answer: "Larkspur supports Google Calendar and Microsoft Outlook. You can connect them from Settings under Connections.", categoryId: "scheduling" },
  { id: "faq-003", question: "What happens if I change plans?", answer: "Your schedule and booking history stay in place when you change plans. In the demo, Checkout updates the plan immediately and adds a receipt to Billing history.", categoryId: "account-billing" },
  { id: "faq-004", question: "How long does it take to get started?", answer: "Most clinics are taking online bookings within an afternoon: set your hours, add a calendar for each clinician and share your booking link.", categoryId: "getting-started" },
  { id: "faq-005", question: "Can my team have different permissions?", answer: "Yes. Each member has a role, such as Administrator, Support, Member or Viewer, that decides which pages they can open and which changes they can make.", categoryId: "getting-started" },
  { id: "faq-006", question: "When are appointment reminders sent?", answer: "By default a reminder goes out 24 hours before each visit. You can change the timing per appointment type and add a second reminder on the day.", categoryId: "scheduling" },
  { id: "faq-007", question: "Can patients reschedule or cancel online?", answer: "Yes. The confirmation and reminder include a link to change the booking, within the notice period your clinic sets.", categoryId: "scheduling" },
  { id: "faq-008", question: "Is there a discount for yearly billing?", answer: "Yearly billing costs ten times the monthly price, so you get two months free. You can switch between monthly and yearly billing at any time.", categoryId: "account-billing" },
  { id: "faq-009", question: "Which payment methods do you accept?", answer: "Larkspur accepts major credit and debit cards. The demo checkout uses the test card 4242 4242 4242 4242 and never charges it.", categoryId: "account-billing" },
]

export type SupportRequest = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  createdAt: Iso
  source: "admin" | "public"
}
