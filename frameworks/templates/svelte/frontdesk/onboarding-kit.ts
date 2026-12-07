import { isEmail } from "./auth-service"
import type { Contact } from "./data"
import type { Message } from "./i18n"
import { readMemberCsv } from "./settings-csv"
import { me, type State } from "./store"

export const onboardingSteps = [
  { value: "workspace", label: "Workspace" },
  { value: "team", label: "Invite team" },
  { value: "calendar", label: "Connect calendar" },
  { value: "contacts", label: "Import contacts" },
  { value: "plan", label: "Pick a plan" },
] as const satisfies { value: string; label: Message }[]
export type OnboardingStep = (typeof onboardingSteps)[number]["value"]
export const timezones = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
export const calendarIntegrations = ["google-calendar", "outlook"]
export const contactsTemplate = "name,email,title,phone\r\nRuth Hale,ruth.hale@birchline.example,Practice director,+1 207 555 0110\r\n"
export type ContactRow = Omit<Contact, "id" | "createdAt">

type ContactPreview = { rows: ContactRow[]; skipped: number; problem?: { message: Message; row?: number } }

export function readContacts(text: string, state: State): ContactPreview {
  const result = readMemberCsv(text)
  if (result.malformedRow !== undefined) return { rows: [], skipped: 0, problem: { message: "Row {row} has an invalid quoted field.", row: result.malformedRow } }
  const headerAt = result.rows.findIndex((row) => row.some(Boolean))
  const headers = result.rows[headerAt]?.map((head) => head.trim().toLowerCase()) ?? []
  const at = (name: string) => headers.indexOf(name)
  if (at("email") < 0 || at("name") < 0) return { rows: [], skipped: 0, problem: { message: "Include name and email columns." } }
  const ownerId = me(state)?.id ?? state.team[0].id
  const seen = new Set(state.contacts.map((contact) => contact.email.toLowerCase()))
  const rows: ContactRow[] = []
  let skipped = 0
  for (const cells of result.rows.slice(headerAt + 1)) {
    if (!cells.some(Boolean)) continue
    const email = (cells[at("email")] ?? "").trim().toLowerCase()
    const name = (cells[at("name")] ?? "").trim()
    if (!isEmail(email) || !name || seen.has(email)) {
      skipped += 1
      continue
    }
    seen.add(email)
    rows.push({
      name, email, title: at("title") >= 0 ? cells[at("title")]?.trim() ?? "" : "", phone: at("phone") >= 0 ? cells[at("phone")]?.trim() || undefined : undefined,
      ownerId, status: "active", tags: [], notes: "",
    })
  }
  if (rows.length > 5000) return { rows: [], skipped: 0, problem: { message: "Import up to 5,000 contacts at a time." } }
  if (!rows.length && !skipped) return { rows, skipped, problem: { message: "Add at least one contact below the header." } }
  return { rows, skipped }
}
