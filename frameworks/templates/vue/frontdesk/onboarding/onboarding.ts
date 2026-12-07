import { isEmail } from "../auth-service"
import type { Contact } from "../data"
import { readMemberCsv } from "../settings-csv"
import { me, type State } from "../store"

export type ContactRow = Omit<Contact, "id" | "createdAt">

export function readContacts(text: string, state: State) {
  const result = readMemberCsv(text)
  if (result.malformedRow !== undefined) return { rows: [], skipped: 0, problem: { message: "Row {row} has an invalid quoted field.", row: result.malformedRow } }
  const headerAt = result.rows.findIndex((row) => row.some(Boolean))
  const headers = result.rows[headerAt]?.map((head) => head.trim().toLowerCase()) ?? []
  const at = (name: string) => headers.indexOf(name)
  if (at("email") < 0 || at("name") < 0) return { rows: [], skipped: 0, problem: { message: "Include name and email columns." } }
  const owner = me(state)?.id ?? state.team[0].id
  const seen = new Set(state.contacts.map((contact) => contact.email.toLowerCase()))
  const rows: ContactRow[] = []
  let skipped = 0
  for (const cells of result.rows.slice(headerAt + 1)) {
    if (!cells.some(Boolean)) continue
    const email = (cells[at("email")] ?? "").trim().toLowerCase()
    const name = (cells[at("name")] ?? "").trim()
    if (!isEmail(email) || !name || seen.has(email)) { skipped++; continue }
    seen.add(email)
    rows.push({
      name, email, title: at("title") >= 0 ? cells[at("title")]?.trim() ?? "" : "", phone: at("phone") >= 0 ? cells[at("phone")]?.trim() || undefined : undefined,
      ownerId: owner, status: "active", tags: [], notes: "",
    })
  }
  if (rows.length > 5000) return { rows: [], skipped: 0, problem: { message: "Import up to 5,000 contacts at a time." } }
  if (!rows.length && !skipped) return { rows, skipped, problem: { message: "Add at least one contact below the header." } }
  return { rows, skipped, problem: undefined }
}

export const CALENDARS = ["google-calendar", "outlook"] as const
