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
export const articles: HelpArticle[] = articleRows.map(([slug, title, summary, categoryId], i) => ({
  id: recordId("article", i), slug, title, summary, body: `<p>${summary}</p><h2>Before you start</h2><p>Make sure you can sign in and have access to the workspace you want to update.</p><h2>Check your changes</h2><p>Ask another teammate to confirm the settings before sharing them with the clinic.</p>`,
  categoryId, authorId: memberId(3 + i % 6), published: true, helpful: 23 + i * 11, unhelpful: i % 3, updatedAt: onDay(-i * 2),
}))

export type Faq = { id: string; question: string; answer: string; categoryId: string }
export const faqs: Faq[] = [
  { id: "faq-001", question: "Can I use Larkspur for more than one clinic?", answer: "Growth and Scale support multiple clinic locations in the same workspace. You can set each location’s availability separately.", categoryId: "getting-started" },
  { id: "faq-002", question: "Which calendars can I connect?", answer: "Larkspur supports Google Calendar and Microsoft Outlook. You can connect them from Settings under Connections.", categoryId: "scheduling" },
  { id: "faq-003", question: "What happens if I change plans?", answer: "Your new plan applies at the next billing date. Your existing scheduling records remain available.", categoryId: "account-billing" },
]
