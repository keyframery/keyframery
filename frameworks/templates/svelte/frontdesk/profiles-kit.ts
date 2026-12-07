import type { Member } from "./data"

export function departmentsOf(team: Member[]) {
  const groups = new Map<string, Member[]>()
  for (const member of team) {
    const key = member.department ?? "Other"
    groups.set(key, [...(groups.get(key) ?? []), member])
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}
