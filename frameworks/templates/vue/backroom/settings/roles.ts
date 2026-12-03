import type { Role } from "../data"

export const ROLES: { value: Role; label: string; hint: string }[] = [
  { value: "owner", label: "Owner", hint: "Everything, including billing and closing the store." },
  { value: "admin", label: "Admin", hint: "Everything except billing." },
  { value: "staff", label: "Staff", hint: "Orders, products and customers." },
  { value: "viewer", label: "Viewer", hint: "Can look at everything, change nothing." },
]
