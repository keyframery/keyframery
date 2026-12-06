/* Shared by the team settings and its dialogs: the roles a person may hand out and the seats left on the plan. */
import { isEmail } from "../auth-service"
import type { RoleId } from "../data"
import { translate } from "../i18n"
import { csvCell } from "../kit"
import type { readMemberCsv } from "../settings-csv"
import { can, type State } from "../store"

export function roleOptions(state: State) {
  return state.roles
    .filter(({ id, permissions }) => id !== "owner" && permissions.every((permission) => can(state, permission)))
    .map(({ id, name, builtIn }) => ({ value: id, label: builtIn ? translate(state.appearance.language, name) : name }))
}

export function availableSeats(state: State) {
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  return plan ? Math.max(0, plan.seats - state.team.length) : Infinity
}

export type ImportMember = { email: string; role: RoleId; name?: string }
export const memberCsvTemplate = [
  ["email", "name", "role"],
  ["mira.dawn@example.com", "Mira Dawn", "member"],
].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n"

export const rowIssues = {
  length: "The column count does not match the header.",
  email: "Enter a valid email address.",
  duplicate: "This email is already in the workspace or file.",
  role: "Use an existing role ID other than owner.",
} as const

export function validateCsv(result: ReturnType<typeof readMemberCsv>, state: State) {
  const headerIndex = result.rows.findIndex((row) => row.some(Boolean))
  const headers = result.rows[headerIndex]?.map((head) => head.toLowerCase()) ?? []
  const emailAt = headers.indexOf("email")
  const nameAt = headers.indexOf("name")
  const roleAt = headers.indexOf("role")
  const options = roleOptions(state)
  const seen = new Set(state.team.map((member) => member.email.toLowerCase()))
  const rows: ImportMember[] = []
  const errors: { row: number; issue: keyof typeof rowIssues }[] = []
  if (emailAt < 0 || new Set(headers).size !== headers.length || result.malformedRow !== undefined) return { rows, errors, malformedRow: result.malformedRow, validHeader: emailAt >= 0 && new Set(headers).size === headers.length }

  result.rows.slice(headerIndex + 1).forEach((cells, index) => {
    if (!cells.some(Boolean)) return
    const row = index + headerIndex + 2
    const email = (cells[emailAt] ?? "").trim().toLowerCase()
    const roleText = cells[roleAt]?.trim().toLowerCase() || "member"
    const role = options.find(({ value }) => value.toLowerCase() === roleText)
    if (cells.length !== headers.length) return void errors.push({ row, issue: "length" })
    if (!isEmail(email)) return void errors.push({ row, issue: "email" })
    if (seen.has(email)) return void errors.push({ row, issue: "duplicate" })
    if (!role) return void errors.push({ row, issue: "role" })
    seen.add(email)
    rows.push({ email, role: role.value, name: cells[nameAt] || undefined })
  })
  return { rows, errors, malformedRow: undefined, validHeader: true }
}
