import { DOMAINS, type Member, type Permission, type Role } from "./data"
import { can, me, type State } from "./store"

export const permissionAreas = [
  ...DOMAINS.map((area) => ({
    label: ({ dashboard: "Dashboards", crm: "CRM" } as Record<string, string>)[area] ?? area[0].toUpperCase() + area.slice(1),
    read: `${area}:read` as Permission,
    write: `${area}:write` as Permission,
  })),
  { label: "Data export", read: "export:read" as const, write: null },
]

export function canGrantRole(state: State, role: Role) {
  return can(state, "team:write") && role.permissions.every((permission) => can(state, permission))
}

export function canEditMember(state: State, member: Member) {
  const role = state.roles.find((entry) => entry.id === member.role)
  if (!role) return false
  if (role.id === "owner") return can(state, "team:write") && me(state)?.id === member.id
  return canGrantRole(state, role)
}
