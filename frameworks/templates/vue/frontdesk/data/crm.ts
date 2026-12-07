import { DAY, iso, onDay, recordId, type Address, type Cents, type Iso } from "./shared"
import { memberId } from "./workspace"

export type Company = {
  id: string
  name: string
  domain: string
  industry: string
  status: "prospect" | "customer" | "former"
  size: number
  ownerId: string
  address: Address
  description: string
  createdAt: Iso
}

export type Contact = {
  id: string
  name: string
  email: string
  title: string
  companyId?: string
  phone?: string
  avatar?: string
  ownerId: string
  status: "active" | "inactive"
  tags: string[]
  notes: string
  createdAt: Iso
}

export type DealStage = { id: string; name: string; color: string; probability: number; kind: "open" | "won" | "lost" }
export type DealLine = { id: string; name: string; quantity: number; price: Cents; planId?: string }
export type Deal = {
  id: string
  name: string
  companyId: string
  contactId?: string
  ownerId: string
  stageId: string
  value: Cents
  /** A whole percentage, from zero through 100. */
  probability: number
  currency: "USD"
  createdAt: Iso
  expectedCloseAt: Iso
  closedAt?: Iso
  winReason?: string
  lossReason?: string
  notes: string
  lineItems: DealLine[]
}
export type Lead = {
  id: string
  name: string
  email: string
  company: string
  companyId?: string
  title: string
  source: "website" | "referral" | "outbound" | "event"
  status: "new" | "contacted" | "qualified" | "converted" | "unqualified"
  ownerId: string
  notes: string
  createdAt: Iso
  contactId?: string
  dealId?: string
}
export type Activity = {
  id: string
  type: "call" | "meeting" | "note"
  title: string
  body: string
  createdAt: Iso
  dueAt?: Iso
  completedAt?: Iso
  duration?: number
  ownerId: string
  contactId?: string
  companyId?: string
  dealId?: string
}

const clinicNames = [
  "Birchline Medical", "Stonewill Health", "Havenridge Clinics", "Cedarview Family Care",
  "Northgate Wellness", "Willowbank Pediatrics", "Alder Vale Dental", "Juniper Reach",
  "Maplebend Internal Medicine", "Flint Harbor Care", "Bluefen Health", "Copperleaf Therapy",
  "Marinwood Physio", "Daybridge Medical", "Oakhaven Pediatrics", "Harborfield Imaging",
  "Fairmeadow Primary Care", "Pinegrove Family Health", "Ridgeline Eye Care", "Willowcrest Clinic",
  "Thistlepoint Health", "Embermere Dental", "Thornwell Care", "Foxglove Pediatrics",
  "Roanfield Wellness", "Saltmere Family Care", "Ivydale Medical", "Millreach Diagnostics",
]
const owner = (i: number) => memberId([2, 6, 9, 14][i % 4])
const cities = ["Portland", "Boston", "Providence", "Albany", "Burlington"]
const regions = ["ME", "MA", "RI", "NY", "VT"]
const postcodes = ["04101", "02108", "02903", "12207", "05401"]
const specialties = ["Primary care", "Multispecialty", "Pediatrics", "Dental", "Behavioral health", "Physical therapy"]

export const companies: Company[] = clinicNames.map((name, i) => {
  const city = i % cities.length
  return {
    id: recordId("company", i), name, domain: `${name.split(" ")[0].toLowerCase()}.example`,
    industry: specialties[i % specialties.length],
    status: i < 24 ? (i === 21 ? "former" : "customer") : "prospect",
    size: 8 + (i * 17) % 210, ownerId: owner(i), createdAt: onDay(-305 + i * 9),
    address: { line1: `${14 + i * 3} Linden Avenue`, city: cities[city], region: regions[city], postcode: postcodes[city], country: "United States" },
    description: `${specialties[i % specialties.length]} practice serving patients in ${cities[city]} and the surrounding area.`,
  }
})

const firstNames = ["Ruth", "Max", "Darcy", "Imani", "Elsie", "Mina", "Hector", "Anita", "Evan", "Mae", "Vera", "Anil", "Erin", "Robin", "Alice", "Reed", "Myra", "Reva", "Hugo", "Mira", "Joseph", "Camille", "Penny", "Farah", "Jamie", "Eve", "Esther", "Jules"]
const surnames = ["Hale", "Ito", "Kim", "Wells", "Tran", "Hayes", "Flores", "Frost", "Price", "Kaur", "Moss", "King", "Lam", "Cline", "Jain", "Ortiz", "Hart"]
const primaryRoles = [
  { title: "Practice director", tags: ["Decision maker", "Renewal"] },
  { title: "Physician owner", tags: ["Decision maker"] },
  { title: "Clinical lead", tags: ["Training"] },
  { title: "Operations director", tags: ["Operations", "Multi-site"] },
] as const
const secondaryRoles = [
  { title: "Clinic administrator", tags: ["Operations"] },
  { title: "Scheduling coordinator", tags: ["Training", "Onboarding"] },
  { title: "Billing manager", tags: ["Billing"] },
  { title: "Front desk lead", tags: ["Operations", "Onboarding"] },
] as const
const contactNotes = [
  "Prefers an email recap after calls. Review no-show rates and reminder replies at the next quarterly check-in.",
  "Wants two weeks of booking data before opening the schedule at a second location. Include the clinic lead on the review.",
  "Keep the Wednesday morning training slot. The team wants to rehearse same-day cancellations with test appointments.",
  "Share the rollout checklist before the next call. New locations need separate hours, with reminders coordinated centrally.",
]

export const contacts: Contact[] = companies.flatMap((company, i) =>
  [0, 1].map((j) => {
    const name = `${firstNames[(i + 13 * j) % firstNames.length]} ${surnames[(i + 9 * j) % surnames.length]}`
    const role = (j ? secondaryRoles : primaryRoles)[(i + j) % 4]
    return {
      id: recordId("contact", i * 2 + j), name, companyId: company.id, title: role.title,
      email: `${name.toLowerCase().replace(" ", ".")}@${company.domain}`, phone: `+1 207 555 01${String(i * 2 + j).padStart(2, "0")}`,
      ownerId: company.ownerId, status: i % 9 === 1 || (j === 1 && i % 6 === 3) ? "inactive" : "active", tags: [...role.tags],
      notes: contactNotes[(i + j) % contactNotes.length],
      createdAt: onDay(-260 + i * 6),
    }
  }),
)

export const dealStages: DealStage[] = [
  { id: "discovery", name: "Discovery", color: "var(--chart-3)", probability: 20, kind: "open" },
  { id: "qualified", name: "Qualified", color: "var(--chart-4)", probability: 40, kind: "open" },
  { id: "proposal", name: "Proposal", color: "var(--chart-2)", probability: 60, kind: "open" },
  { id: "negotiation", name: "Negotiation", color: "var(--chart-1)", probability: 80, kind: "open" },
  { id: "won", name: "Closed won", color: "oklch(0.63 0.14 149)", probability: 100, kind: "won" },
  { id: "lost", name: "Closed lost", color: "var(--muted-foreground)", probability: 0, kind: "lost" },
]

const dealTitles = ["Annual renewal", "Intake rollout", "Scheduling pilot", "Location expansion", "Care network onboarding", "Reminder upgrade"]
export const deals: Deal[] = Array.from({ length: 42 }, (_, i) => {
  const companyIndex = i === 0 ? 2 : (i * 5) % companies.length
  const company = companies[companyIndex]
  const stage = dealStages[i === 0 ? 3 : [0, 1, 3, 2, 4, 0, 4, 5, 2, 1, 4, 3][i % 12]]
  const closedAt = stage.kind === "open" ? undefined : onDay(i % 4 === 0 || i === 7 ? -(i % 6) : -(i * 7 % 115))
  const value = (5_400 + (i * 1_137 % 26_000)) * 100
  return {
    id: recordId("deal", i), name: `${company.name.split(" ")[0]} · ${dealTitles[i % dealTitles.length]}`, companyId: company.id,
    contactId: contacts[companyIndex * 2].id, ownerId: i === 0 ? memberId(2) : owner(i + Math.floor(i / 12)),
    stageId: stage.id, probability: stage.probability, value, currency: "USD",
    createdAt: closedAt ? iso(Date.parse(closedAt) - (8 + i % 22) * DAY) : onDay(i < 24 ? -(i * 3 % 22) : -(22 + i * 5 % 100)),
    expectedCloseAt: closedAt ?? onDay(2 + i * 5 % 58), closedAt,
    winReason: stage.kind === "won" ? "The clinic approved the rollout schedule and signed the annual agreement." : undefined,
    lossReason: stage.kind === "lost" ? "Decision postponed to the next fiscal year." : undefined,
    notes: i === 0 ? "All three clinics are in scope. Review the usage report with Darcy before the decision meeting." : "Confirm the schedule with the practice manager before sharing the rollout plan.",
    lineItems: [{ id: recordId("deal-line", i), name: "Larkspur annual agreement", quantity: 1, price: value, planId: i % 3 === 0 ? "scale" : "growth" }],
  }
})

export const leads: Lead[] = companies.slice(-8).flatMap((company, i) =>
  [0, 1].map((j) => {
    const contact = contacts[(companies.length - 8 + i) * 2 + j]
    return {
      id: recordId("lead", i * 2 + j), name: contact.name, email: `${contact.email.split("@")[0]}.intake@${company.domain}`, company: company.name,
      companyId: company.id, title: contact.title, ownerId: owner(i), source: (["website", "referral", "outbound", "event"] as const)[i % 4],
      status: (["new", "contacted", "qualified"] as const)[(i + j) % 3], createdAt: onDay(-i * 3 - j),
      notes: j ? "Asked about connecting a shared Outlook calendar." : "Interested in reducing time on the phone for intake.",
    }
  }),
)

const activityTitles = ["Renewal review", "Pilot kickoff", "Reminder preferences", "Implementation check-in", "Scheduling walkthrough", "Import requirements", "Follow-up with clinic director"]
export const activities: Activity[] = Array.from({ length: 42 }, (_, i) => {
  const deal = deals[i]
  const at = onDay(-Math.floor(i / 2), 10 + i % 4, i * 13 % 60)
  const type = i === 14 ? "meeting" : (["call", "meeting", "note"] as const)[i % 3]
  return {
    id: recordId("activity", i), type, title: i === 14 ? "Pediatrics pilot review" : activityTitles[i % activityTitles.length], ownerId: deal.ownerId,
    body: i === 0 ? "Darcy confirmed the renewal decision date. Shared the updated rollout summary." : i === 14 ? "Alice approved the new-visit booking rules. Send the front desk the test link before Wednesday’s training." : "Documented next steps and sent a summary to the clinic team.",
    createdAt: at, dueAt: type !== "note" ? at : undefined, completedAt: at, duration: type !== "note" ? [15, 30, 45][i % 3] : undefined,
    contactId: deal.contactId, companyId: deal.companyId, dealId: deal.id,
  }
})
