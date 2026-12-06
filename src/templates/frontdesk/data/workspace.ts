import { PERMISSIONS, onDay, recordId, type Domain, type FeedEntry, type Iso, type Member, type Notification, type Permission, type Role, type Workspace, type WorkspaceSettings } from "./shared"

const read = (...domains: Domain[]): Permission[] => domains.map<Permission>((domain) => `${domain}:read`)
const write = (...domains: Domain[]): Permission[] => domains.flatMap<Permission>((domain) => [`${domain}:read`, `${domain}:write`])
const collaboration: Permission[] = [...write("mail", "chat", "calendar", "tasks", "projects", "files", "notes"), "feed:write"]
export const roles: Role[] = [
  { id: "owner", name: "Owner", description: "Full access to Larkspur and its workspace settings.", permissions: [...PERMISSIONS], builtIn: true },
  { id: "admin", name: "Administrator", description: "Manages workspace operations, access and billing.", permissions: [...PERMISSIONS], builtIn: true },
  { id: "sales", name: "Sales", description: "Manages the pipeline and works across shared apps.", permissions: [...read("dashboard", "billing", "team", "settings"), ...write("crm"), ...collaboration], builtIn: true },
  { id: "support", name: "Support", description: "Manages support conversations and sees customer records.", permissions: [...read("dashboard", "crm", "team", "settings"), ...write("support"), ...collaboration], builtIn: true },
  { id: "member", name: "Member", description: "Works in the team's shared apps and project spaces.", permissions: [...read("dashboard", "team", "settings"), ...collaboration], builtIn: true },
  { id: "viewer", name: "Viewer", description: "Reads shared work and sales reports.", permissions: [...read("dashboard", "calendar", "tasks", "projects", "files", "notes", "crm", "team", "settings"), "feed:write"], builtIn: true },
]

export const settings: WorkspaceSettings = {
  name: "Larkspur",
  legalName: "Larkspur Scheduling, Inc.",
  email: "hello@larkspur.example",
  timezone: "America/New_York",
  currency: "USD",
  address: { line1: "78 Linden Avenue", city: "Portland", region: "ME", postcode: "04101", country: "United States" },
}
export const workspaces: Workspace[] = [
  { id: "larkspur", name: settings.name, plan: "Growth", shortcut: "L", description: "Scheduling software for independent clinics and care networks.", createdAt: onDay(-977) },
]

const people: [name: string, title: string, department: string, role: string][] = [
  ["Maya Chen", "Workspace owner", "Operations", "owner"],
  ["Eli Navarro", "Head of Product", "Product", "admin"],
  ["Nora Bell", "Account Executive", "Sales", "sales"],
  ["Jonah Brooks", "Customer Success Lead", "Support", "support"],
  ["Leila Haddad", "Product Designer", "Product", "member"],
  ["Iris Okafor", "Engineering Lead", "Engineering", "admin"],
  ["Theo Park", "Account Executive", "Sales", "sales"],
  ["Amara Singh", "Implementation Specialist", "Support", "support"],
  ["Luca Moretti", "Product Engineer", "Engineering", "member"],
  ["Sofia Reyes", "Sales Operations", "Sales", "sales"],
  ["Rowan Miller", "Content Lead", "Marketing", "member"],
  ["Priya Raman", "Support Specialist", "Support", "support"],
  ["Samira Davis", "People Operations", "People", "admin"],
  ["Owen Wright", "Finance Lead", "Operations", "admin"],
  ["Ada van Dijk", "Account Executive", "Sales", "sales"],
  ["Miles Ward", "Platform Engineer", "Engineering", "member"],
  ["Daniela Costa", "Support Specialist", "Support", "support"],
  ["Finn Walsh", "Product Manager", "Product", "member"],
  ["Hana Kim", "Researcher", "Product", "member"],
  ["Zara Bennett", "QA Engineer", "Engineering", "member"],
  ["Tomas Silva", "Partnerships", "Marketing", "member"],
  ["Avery Morgan", "Advisor", "Operations", "viewer"],
  ["Nadia Ali", "Account Executive", "Sales", "sales"],
  ["Oliver Hughes", "Support Specialist", "Support", "support"],
]

export const team: Member[] = people.map(([name, title, department, role], i) => ({
  id: recordId("user", i),
  name,
  title,
  department,
  role,
  email: `${i === 0 ? "maya" : name.toLowerCase().replaceAll(" ", ".")}@larkspur.example`,
  status: i > 21 ? "invited" : "active",
  lastActive: onDay(i > 21 ? -2 : -(i % 5), 8 + (i % 6), (i * 7) % 60),
  emailVerifiedAt: i > 21 ? undefined : onDay(-170 - i * 5),
  timezone: "America/New_York",
  ...(i === 0 ? { bio: "I work with clinic teams and help our own team keep their work moving.", phone: "+1 207 555 0142" } : {}),
}))

export const demoMember = team[0]
export const memberId = (i: number) => team[i % team.length].id

export type AccountSession = { id: string; device: string; browser: string; location: string; lastActive: Iso; current: boolean }
export type SecurityEvent = { id: string; at: Iso; title: string; detail: string }
export type NotificationEvent = "activity" | "billing" | "product" | "weekly"
export type NotificationChannel = "inApp" | "email"
export type NotificationPreferences = Record<NotificationEvent, Record<NotificationChannel, boolean>>

export type Account = {
  twoStep: boolean
  sessions: AccountSession[]
  securityLog: SecurityEvent[]
  notifications: NotificationPreferences
}

export const defaultAccount = (): Account => ({
  twoStep: false,
  sessions: [],
  securityLog: [],
  notifications: {
    activity: { inApp: true, email: true },
    billing: { inApp: true, email: true },
    product: { inApp: true, email: false },
    weekly: { inApp: false, email: true },
  },
})
export const demoAccount: Account = {
  ...defaultAccount(),
  twoStep: true,
  sessions: [
    { id: "session-desktop", device: "MacBook Pro", browser: "Chrome on macOS", location: "Portland, ME", lastActive: onDay(0, 13, 52), current: true },
    { id: "session-mobile", device: "iPhone", browser: "Safari on iOS", location: "Portland, ME", lastActive: onDay(-1, 17, 6), current: false },
    { id: "session-tablet", device: "iPad", browser: "Safari on iPadOS", location: "Boston, MA", lastActive: onDay(-12, 8, 42), current: false },
  ],
  securityLog: [
    { id: "security-003", at: onDay(0, 8, 52), title: "Signed in", detail: "Chrome on macOS · Portland, ME" },
    { id: "security-002", at: onDay(-14, 11, 21), title: "Password changed", detail: "Account settings" },
    { id: "security-001", at: onDay(-35, 9, 38), title: "Two-step verification enabled", detail: "Authenticator app" },
  ],
}

export type Integration = {
  id: string
  name: string
  description: string
  connected: boolean
  account?: string
}

export const integrations: Integration[] = [
  { id: "google-calendar", name: "Google Calendar", description: "Share clinic appointments and availability.", connected: true, account: demoMember.email },
  { id: "slack", name: "Slack", description: "Send ticket and pipeline updates to your team.", connected: true, account: "Larkspur workspace" },
  { id: "stripe", name: "Stripe", description: "Sync customer payments and subscription events.", connected: false },
  { id: "outlook", name: "Microsoft Outlook", description: "Keep meetings in sync with your Outlook calendar.", connected: false },
  { id: "zoom", name: "Zoom", description: "Add meeting links to scheduling events.", connected: false },
]

export const API_SCOPES = ["contacts:read", "contacts:write", "appointments:read", "appointments:write", "billing:read"] as const
export type ApiScope = (typeof API_SCOPES)[number]
export type ApiKey = { id: string; name: string; token: string; prefix: string; scopes: ApiScope[]; createdAt: Iso; lastUsedAt?: Iso; revokedAt?: Iso }

export const apiKeys: ApiKey[] = [
  { id: "key-001", name: "Clinic reporting", token: "lk_demo_7af59dc86b7e", prefix: "lk_demo_7af5", scopes: ["contacts:read", "appointments:read", "billing:read"], createdAt: onDay(-123), lastUsedAt: onDay(0, 8) },
  { id: "key-002", name: "Availability sync", token: "lk_demo_c3b60a99752a", prefix: "lk_demo_c3b6", scopes: ["appointments:read", "appointments:write"], createdAt: onDay(-51), lastUsedAt: onDay(-2) },
]

export const notifications: Notification[] = [
  { id: "notice-001", kind: "ticket", title: "New reply from Birchline Medical", body: "Ruth added a screenshot to ticket #1042.", to: "/support/tickets/ticket-001", at: onDay(0, 13, 38), read: false },
  { id: "notice-002", kind: "deal", title: "Havenridge renewal moved to negotiation", body: "Nora Bell updated the deal after this morning’s call.", to: "/crm/deals/deal-001", at: onDay(0, 11, 8), read: false },
  { id: "notice-003", kind: "task", title: "Review the clinic onboarding guide", body: "Leila Haddad assigned this to you.", to: "/tasks/task-001", at: onDay(0, 9, 15), read: false },
  { id: "notice-004", kind: "invoice", title: "An invoice is due tomorrow", body: "Stonewill Health is due to renew.", to: "/billing/invoices/invoice-002", at: onDay(-1, 16), read: false },
  { id: "notice-005", kind: "calendar", title: "Clinic onboarding sync", body: "Jonah Brooks invited you to the kickoff.", to: "/calendar/event-001", at: onDay(-1, 11), read: true },
  { id: "notice-006", kind: "mail", title: "Northgate availability", body: "Elsie sent her preferred windows for the pilot.", to: "/mail/mail-001", at: onDay(-1, 10), read: true },
  { id: "notice-007", kind: "team", title: "Nadia Ali was invited", body: "Her invitation to the Sales team is pending.", to: "/settings/team", at: onDay(-2), read: true },
]

export const feed: FeedEntry[] = [
  { id: "feed-001", authorId: memberId(3), kind: "project", title: "First clinic live on the new intake flow", body: "The Cedarview team opened their first online intake slots this morning. We’ll watch conversion through the week and share what we learn.", at: onDay(0, 11, 24), to: "/projects/project-001", reactions: [{ emoji: "👍", memberIds: [memberId(0), memberId(4), memberId(7)] }], comments: [{ id: "feed-comment-001", authorId: memberId(4), body: "Their front desk team had good feedback on the reminder wording. I’ll add it to the review.", at: onDay(0, 12, 10) }] },
  { id: "feed-002", authorId: memberId(2), kind: "deal", title: "Havenridge renewal is in negotiation", body: "We have a decision meeting next week. Thanks to the implementation team for getting the access review wrapped up.", at: onDay(0, 10), to: "/crm/deals/deal-001", reactions: [{ emoji: "👍", memberIds: [memberId(1)] }], comments: [] },
  { id: "feed-003", authorId: memberId(5), kind: "release", title: "December scheduling update", body: "The new calendar sync now handles split shifts. We’re rolling it out to the pilot group on Wednesday.", at: onDay(-2, 15), to: "/team/blog/post-001", reactions: [], comments: [] },
  { id: "feed-004", authorId: memberId(12), kind: "member", title: "Welcome to the Sales team, Nadia", body: "Nadia will join our clinic partnerships team this month after working on practice operations in Maine.", at: onDay(-3, 10), to: "/team/users/user-023", reactions: [{ emoji: "👋", memberIds: [memberId(0), memberId(2)] }], comments: [] },
]
