import type { Member } from "../data"

export const userProfilePath = (id: string) => `/profiles/user/${encodeURIComponent(id)}`
export const roleBadge = (role: string) => role === "owner" || role === "admin" ? "default" : "secondary"

export function departmentsOf(team: Member[]) {
  const groups = new Map<string, Member[]>()
  for (const member of team) {
    const key = member.department ?? "Other"
    groups.set(key, [...(groups.get(key) ?? []), member])
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}
