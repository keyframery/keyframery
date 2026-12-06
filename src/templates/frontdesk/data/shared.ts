/* Frontdesk is a fictional workspace. UTC timestamps and fixed IDs keep the preview identical
   on the server and client. Every monetary amount is an integer in US cents. */

export type Iso = string
export type Cents = number
export type RoleId = string
export type Language = "en" | "es" | "ar"

export const DAY = 86_400_000
export const TODAY = Date.UTC(2026, 11, 6)
export const NOW = TODAY + 14 * 3_600_000
export const iso = (value: number) => new Date(value).toISOString()
export const onDay = (offset = 0, hour = 9, minute = 0) => iso(TODAY + offset * DAY + (hour * 60 + minute) * 60_000)
export const recordId = (prefix: string, i: number) => `${prefix}-${String(i + 1).padStart(3, "0")}`

export const DOMAINS = [
  "dashboard", "mail", "chat", "calendar", "tasks", "projects", "files", "notes",
  "crm", "billing", "support", "team", "hiring", "blog", "settings",
] as const
export type Domain = (typeof DOMAINS)[number]
export type Permission = `${Domain}:${"read" | "write"}` | "export:read" | "feed:write"
export const PERMISSIONS: Permission[] = [...DOMAINS.flatMap((domain) => [`${domain}:read` as const, `${domain}:write` as const]), "export:read", "feed:write"]

export type Role = {
  id: RoleId
  name: string
  description: string
  permissions: Permission[]
  builtIn: boolean
}

export type Member = {
  id: string
  name: string
  email: string
  role: RoleId
  title: string
  status: "active" | "invited" | "unverified"
  lastActive: Iso
  avatar?: string
  emailVerifiedAt?: Iso
  phone?: string
  bio?: string
  timezone?: string
  department?: string
}

export type Address = { line1: string; city: string; region?: string; postcode: string; country: string }
export type Workspace = { id: string; name: string; plan: string; shortcut: string; description: string; createdAt: Iso }
export type WorkspaceSettings = {
  name: string
  legalName: string
  email: string
  timezone: string
  currency: "USD"
  address: Address
}

export type NotificationKind = "deal" | "ticket" | "invoice" | "team" | "task" | "mail" | "calendar"
export type Notification = { id: string; title: string; body: string; kind: NotificationKind; at: Iso; read: boolean; to?: string }
export type FeedEntry = {
  id: string
  authorId: string
  title: string
  body: string
  at: Iso
  kind: "update" | "deal" | "project" | "member" | "release"
  to?: string
  reactions: { emoji: string; memberIds: string[] }[]
  comments: Comment[]
}
export const feedKinds: readonly FeedEntry["kind"][] = ["update", "project", "deal", "release", "member"]
export const feedReactions: readonly string[] = ["👍", "🎉", "❤️", "👀", "👋"]
export type Comment = { id: string; authorId: string; body: string; at: Iso }
export type Attachment = { id: string; name: string; type: string; size: number; fileId?: string; url?: string }
export type ChecklistItem = { id: string; title: string; done: boolean }
