/* Larkspur's state lasts for the preview session. Writes run through a named action, a permission
   check and one synchronous transition. A real backend can replace an action's implementation
   without changing the page that calls it. */

import { inject, provide, shallowReactive, type InjectionKey } from "vue"

import { createToaster } from "@/components/keyframery/toast"

import { checkStoreWrite, currentAgentSource } from "./agent"
import { fill } from "./crm-strings"
import { isPastDay, MAX_CENTS } from "./crm-values"
import * as seed from "./data"
import { t as translated } from "./i18n"
import type { TeamStoreMessage } from "./team-strings"
import type {
  Account, AccountSession, ApiScope, Attachment, ChatMessage, Comment, Company, Contact,
  Deal, Domain, FeedEntry, Invoice, Iso, Language, MailFolderId, MailMessage, MailThread, Member,
  NotificationChannel, NotificationEvent, PaymentMethod, Permission, RoleId, Subscription, TaskStatus,
  SupportRequest, Ticket, WorkspaceFile, WorkspaceSettings,
} from "./data"
import { count } from "./format"
import { t, translate, type Message } from "./i18n"
import { inMailbox } from "./mail-data"
import { storeText, stripIsolates, type StoreMessage } from "./store-messages"
import { ticketNow } from "./ticket-metrics"

export type Theme = "light" | "dark" | "system"
export type SidebarStyle = "inset" | "floating" | "plain"
export type Density = "comfortable" | "compact"
export type Dir = "ltr" | "rtl"
export type Period = 7 | 30 | 90
export type Appearance = {
  theme: Theme
  sidebar: SidebarStyle
  density: Density
  dir: Dir
  speed: number
  layout: "vertical" | "compact" | "horizontal" | "two-column"
  skin: "default" | "semi-dark"
  cards: "bordered" | "shadowed"
  width: "full" | "boxed"
  accent: "teal" | "blue" | "green" | "amber" | "rose" | "slate"
  language: Language
}

export const DEFAULT_APPEARANCE: Appearance = {
  theme: "system", sidebar: "inset", density: "comfortable", dir: "ltr", speed: 1,
  layout: "vertical", skin: "default", cards: "bordered", width: "full", accent: "teal", language: "en",
}

const collections = {
  workspaces: seed.workspaces, team: seed.team, roles: seed.roles,
  contacts: seed.contacts, companies: seed.companies, deals: seed.deals, dealStages: seed.dealStages,
  leads: seed.leads, activities: seed.activities, invoices: seed.invoices, plans: seed.plans,
  subscriptions: seed.subscriptions, tickets: seed.tickets, savedReplies: seed.savedReplies,
  mailThreads: seed.mailThreads, mailLabels: seed.mailLabels, channels: seed.channels,
  directMessages: seed.directMessages, calendars: seed.calendars, events: seed.events, projects: seed.projects,
  boards: seed.boards, tasks: seed.tasks, files: seed.files, folders: seed.folders, notes: seed.notes,
  jobs: seed.jobs, candidates: seed.candidates, posts: seed.posts, feed: seed.feed, articles: seed.articles,
  helpCategories: seed.helpCategories, faqs: seed.faqs, notifications: seed.notifications,
  paymentMethods: seed.paymentMethods, billingHistory: seed.billingHistory, integrations: seed.integrations, apiKeys: seed.apiKeys,
}
type Collection = keyof typeof collections
type Row<K extends Collection> = (typeof collections)[K][number]
type Patch<T> = Partial<Omit<T, "id">>
type Draft<T> = Omit<T, "id"> & { id?: string }

export type State = typeof collections & {
  settings: WorkspaceSettings
  workspace: string
  workspacePlanId: string
  workspacePlanInterval: Subscription["interval"]
  mrrHistory: seed.MrrMonth[]
  analytics: seed.Analytics
  mailFolders: seed.MailFolder[]
  /** The current preview identity and the account most recently used on this device. */
  session: { memberId: string; locked: boolean } | null
  lastMemberId: string
  passwords: Record<string, string>
  viewAs: RoleId | null
  account: Account
  accounts: Record<string, Account>
  appearance: Appearance
  period: Period
  articleVotes: Partial<Record<string, boolean>>
  supportRequests: SupportRequest[]
}

export const initialState = (): State => ({
  ...collections,
  settings: seed.settings,
  workspace: seed.workspaces[0].id,
  workspacePlanId: seed.workspacePlanId,
  workspacePlanInterval: "monthly",
  mrrHistory: seed.mrrHistory,
  analytics: seed.analytics,
  mailFolders: seed.mailFolders,
  session: { memberId: seed.demoMember.id, locked: false },
  lastMemberId: seed.demoMember.id,
  passwords: {},
  viewAs: null,
  account: seed.demoAccount,
  accounts: { [seed.demoMember.id]: seed.demoAccount },
  appearance: DEFAULT_APPEARANCE,
  period: 30,
  articleVotes: {},
  supportRequests: [],
})

export const me = (state: State) => state.team.find((member) => member.id === state.session?.memberId) ?? null
export const workspaceOf = (state: State) => state.workspaces.find((workspace) => workspace.id === state.workspace) ?? state.workspaces[0]
export const effectiveRole = (state: State) => state.roles.find((role) => role.id === (state.viewAs ?? me(state)?.role))
export function can(state: State, permission: Permission) {
  if (state.session?.locked) return false
  const permissions = state.roles.find((role) => role.id === me(state)?.role)?.permissions
  return !!permissions?.includes(permission) && (!state.viewAs || !!effectiveRole(state)?.permissions.includes(permission))
}
export const unreadCount = (state: State) => state.notifications.filter((notice) => !notice.read).length
export const range = (period: Period, back = 0): [number, number] => {
  const end = seed.TODAY + (1 - back * period) * seed.DAY
  return [end - period * seed.DAY, end]
}
export const inRange = (date: Iso | null | undefined, [start, end]: [number, number]) => {
  const time = date ? Date.parse(date) : NaN
  return time >= start && time < end
}

const storeToaster = createToaster()
export { storeToaster as toaster }

/** The mutation descriptor Ask records. The action body is synchronous and never escapes the store. */
export type Action = { type: string; id?: string; collection?: Collection }
export type StoreCheckpoint = { state: State; edits: number }
export type StoreWrite = { action: Action; state: State; confirmation?: string }

export function sameRestoreScope(before: State, current: State) {
  const sessionId = (state: State) => state.account.sessions.find((session) => session.current)?.id
  return before.workspace === current.workspace && before.session?.memberId === current.session?.memberId &&
    before.session?.locked === current.session?.locked && sessionId(before) === sessionId(current) &&
    before.viewAs === current.viewAs && me(before)?.role === me(current)?.role
}
type Apply = (action: Action, update: (state: State) => State, permission?: Permission) => void

// Associate feedback with immutable snapshots without adding the visit language to persisted state.
const feedbackLanguages = new WeakMap<State, () => Language>()
const feedbackLanguage = (state: State) => feedbackLanguages.get(state)?.() ?? state.appearance.language

const nowIso = () => seed.iso(Math.max(Date.now(), seed.NOW))
/** A new record id, like `deal-line-3f2a…`. Pages use it for rows they build before a write (a deal's line items). */
export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`
const emailAddress = (email: string) => email.trim().toLowerCase()
const activeMember = (state: State) => {
  const member = me(state)
  if (!member || state.session?.locked) throw new Error(t(feedbackLanguage(state), "Sign in to make this change."))
  return member
}

function setAccount(state: State, account: Account, memberId = activeMember(state).id): State {
  const accountId = state.session?.memberId ?? state.lastMemberId
  return { ...state, account: accountId === memberId ? account : state.account, accounts: { ...state.accounts, [memberId]: account } }
}

function audit(account: Account, title: string, detail: string): Account {
  return { ...account, securityLog: [{ id: newId("security"), title, detail, at: nowIso() }, ...account.securityLog] }
}

function signedIn(state: State, member: Member): State {
  const at = nowIso()
  const before = state.accounts[member.id] ?? seed.defaultAccount()
  const current: AccountSession = { id: newId("session"), device: "This device", browser: "Web browser", location: "Current session", lastActive: at, current: true }
  const sessions = before.sessions.filter((session) => !session.current)
  const account = audit({ ...before, sessions: [current, ...sessions] }, "Signed in", current.device)
  return {
    ...state,
    team: state.team.map((person) => person.id === member.id ? { ...member, lastActive: at } : person),
    session: { memberId: member.id, locked: false }, lastMemberId: member.id, viewAs: null,
    account, accounts: { ...state.accounts, [member.id]: account },
  }
}

function recordMessage(language: Language, key: Message, label: string) {
  return t(language, key).replace("{record}", () => translate(language, label))
}

function findRequiredRow<T extends { id: string }>(rows: T[], id: string, label: string, language: Language): T {
  const row = rows.find((entry) => entry.id === id)
  if (!row) throw new Error(recordMessage(language, "{record} could not be found.", label))
  return row
}

/** Scope errors read in the person's language; Ask and every other caller hit the same checks. */
function scopeError(state: State, key: Message) {
  return new Error(t(feedbackLanguage(state), key))
}

/** Mail verbs only reach threads in the active member's own mailbox. */
function requireMailbox(state: State, ids: Iterable<string>) {
  const email = activeMember(state).email
  for (const id of ids) {
    if (!inMailbox(findRequiredRow(state.mailThreads, id, "Conversation", feedbackLanguage(state)), email)) throw scopeError(state, "This conversation isn’t in your mailbox.")
  }
}

/** Chat verbs only reach conversations the active member belongs to. */
function requireMembership(state: State, conversation: { memberIds: string[] }) {
  if (!conversation.memberIds.includes(activeMember(state).id)) throw scopeError(state, "You aren’t a member of this conversation.")
}

/** An error in the workspace language. */
const fail = (state: State, key: StoreMessage, vars?: Record<string, string | number>) => new Error(storeText(feedbackLanguage(state), key, vars))

/** Copies only the listed keys that the caller actually passed. Agents can send any object. */
function pick<T extends object, K extends keyof T>(patch: Partial<T>, keys: readonly K[]): Partial<Pick<T, K>> {
  const out: Partial<Pick<T, K>> = {}
  for (const key of keys) if (Object.hasOwn(patch, key)) out[key] = patch[key]
  return out
}

export const INVOICE_FIELDS = ["companyId", "contactId", "dueAt", "lineItems", "taxRate", "discount", "notes"] as const
export const SUBSCRIPTION_FIELDS = ["companyId", "seats", "renewsAt"] as const
export const TICKET_FIELDS = ["subject", "priority", "channel", "tags", "companyId", "contactId", "slaDueAt", "csat"] as const
export const ROLE_FIELDS = ["name", "description", "permissions"] as const

/** Money and numbering rules every invoice write meets, from the editor, Ask or an agent. */
function checkInvoice(state: State, invoice: Pick<Invoice, "companyId" | "lineItems" | "taxRate" | "discount" | "number"> & { id?: string }) {
  if (!state.companies.some((company) => company.id === invoice.companyId)) throw fail(state, "Choose a company for this invoice.")
  if (!Array.isArray(invoice.lineItems) || invoice.lineItems.length < 1) throw fail(state, "Add at least one line item.")
  for (const line of invoice.lineItems) {
    if (!(Number.isFinite(line.quantity) && line.quantity > 0)) throw fail(state, "Each line item needs a quantity above zero.")
    if (!(Number.isFinite(line.price) && line.price >= 0)) throw fail(state, "Each line item needs a price of zero or more.")
  }
  if (!(Number.isFinite(invoice.taxRate) && invoice.taxRate >= 0 && invoice.taxRate <= 100)) throw fail(state, "Enter a tax rate from 0 to 100.")
  const { subtotal } = seed.invoiceTotals(invoice.lineItems, invoice.taxRate, 0)
  if (!(Number.isFinite(invoice.discount) && invoice.discount >= 0 && invoice.discount <= subtotal)) throw fail(state, "Enter a discount between zero and the subtotal.")
  const number = invoice.number?.trim()
  if (!number) throw fail(state, "Enter an invoice number.")
  if (state.invoices.some((row) => row.id !== invoice.id && row.number.trim().toLowerCase() === number.toLowerCase())) throw fail(state, "Invoice number {number} is already in use.", { number })
}

function checkRoleName(state: State, name: unknown, id?: string) {
  const trimmed = typeof name === "string" ? stripIsolates(name).trim() : ""
  if (!trimmed) throw fail(state, "Enter a role name.")
  if (state.roles.some((role) => role.id !== id && role.name.trim().toLowerCase() === trimmed.toLowerCase())) throw fail(state, "A role named {name} already exists.", { name: trimmed })
  return trimmed
}

/** The actor must hold every permission a role has before changing, copying or deleting it. */
function checkGrantable(state: State, role: seed.Role) {
  if (!can(state, "team:write") || role.permissions.some((permission) => !can(state, permission))) throw fail(state, "You can only change roles whose access you have.")
}

function checkTicketOpen(state: State, ticket: Ticket) {
  if (ticket.mergedIntoId) throw fail(state, "This ticket was merged into another ticket and can’t be changed.")
}

const resolvedFor = (ticket: Ticket, status: Ticket["status"], at: Iso) =>
  status === "closed" || status === "resolved" ? ticket.resolvedAt ?? at : undefined

function withRow<K extends Collection>(state: State, key: K, row: Row<K>) {
  return { ...state, [key]: state[key].map((entry) => entry.id === row.id ? row : entry) }
}

function memberDraft(state: State, candidate: { email: string; role: RoleId; name?: string }, status: Member["status"]): Member {
  const email = emailAddress(candidate.email)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.")
  if (state.team.some((member) => member.email === email)) {
    throw new Error(t(feedbackLanguage(state), "{email} already belongs to a workspace member.").replace("{email}", () => email))
  }
  findRequiredRow(state.roles, candidate.role, "Role", feedbackLanguage(state))
  return { id: newId("user"), email, name: candidate.name?.trim() || email.split("@")[0], role: candidate.role, status, title: "", lastActive: nowIso() }
}

type Invite = { email: string; role: RoleId; name?: string }

function checkAssignableRole(state: State, roleId: RoleId) {
  if (roleId === "owner") throw new Error("The owner role can’t be assigned.")
  const role = findRequiredRow(state.roles, roleId, "Role", feedbackLanguage(state))
  if (role.permissions.some((permission) => !can(state, permission))) throw new Error("You can only assign access you have.")
}

function checkMemberAccess(state: State, member: Member) {
  if (member.role === "owner" && state.session?.memberId === member.id) return
  checkAssignableRole(state, member.role)
}

export class SeatLimitError extends Error {}

function checkSeats(state: State, seatsAdded: number) {
  const plan = findRequiredRow(state.plans, state.workspacePlanId, "Workspace plan", feedbackLanguage(state))
  if (state.team.length + seatsAdded > plan.seats) throw new SeatLimitError(translate(feedbackLanguage(state), "The workspace has reached its plan’s seat limit."))
}

/** A store error in the reader's language, so Ask, agents and the page all show the same text. */
const teamFail = (state: State, key: TeamStoreMessage, vars: Record<string, string | number> = {}) =>
  new Error(translate(feedbackLanguage(state), key).replace(/\{(\w+)\}/g, (match, name: string) => name in vars ? String(vars[name]) : match))

const isEmailAddress = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const isFuture = (at: string) => Number.isFinite(Date.parse(at)) && Date.parse(at) > Math.max(Date.now(), seed.NOW)

type PostContent = Pick<seed.Post, "title" | "excerpt" | "body" | "tags" | "slug">
/** Only the writing of a post; status and dates change through publishPost and unpublishPost. */
function postContent(state: State, patch: Partial<PostContent>, id: string): Partial<PostContent> {
  const out: Partial<PostContent> = {}
  if (patch.title !== undefined) {
    const title = String(patch.title).trim()
    if (!title) throw teamFail(state, "Enter a title.")
    if (title.length > 160) throw teamFail(state, "Titles can be up to {max} characters.", { max: 160 })
    out.title = title
  }
  if (patch.excerpt !== undefined) {
    const excerpt = String(patch.excerpt).trim()
    if (!excerpt) throw teamFail(state, "Write a one- or two-sentence excerpt.")
    if (excerpt.length > 200) throw teamFail(state, "Keep the excerpt under 200 characters.")
    out.excerpt = excerpt
  }
  if (patch.body !== undefined) {
    if (typeof patch.body !== "string" || patch.body.length > 200_000) throw teamFail(state, "Write the post before saving it.")
    out.body = patch.body
  }
  if (patch.tags !== undefined) {
    if (!Array.isArray(patch.tags) || patch.tags.length > 10 || patch.tags.some((tag) => typeof tag !== "string" || !tag.trim() || tag.length > 40)) throw teamFail(state, "Use up to 10 topics.")
    out.tags = [...new Set(patch.tags.map((tag) => tag.trim()))]
  }
  if (patch.slug !== undefined) {
    const slug = String(patch.slug)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) throw teamFail(state, "Use lowercase letters, numbers and single hyphens.")
    if (state.posts.some((row) => row.id !== id && row.slug === slug)) throw teamFail(state, "Another post already uses this address.")
    out.slug = slug
  }
  return out
}

const JOB_STATUSES: seed.Job["status"][] = ["draft", "open", "closed"]
const JOB_TYPES: seed.Job["type"][] = ["Full-time", "Part-time", "Contract"]
function checkJob(state: State, job: seed.Job) {
  if (!job.title?.trim()) throw teamFail(state, "Enter a job title.")
  if (!JOB_STATUSES.includes(job.status)) throw teamFail(state, "Choose draft, open or closed.")
  if (!JOB_TYPES.includes(job.type)) throw teamFail(state, "Choose full-time, part-time or contract.")
  if (!state.team.some((member) => member.id === job.hiringManagerId)) throw teamFail(state, "Choose a hiring manager from the team.")
  return job
}

const CANDIDATE_SOURCES: seed.Candidate["source"][] = ["referral", "careers", "direct"]
function checkCandidate(state: State, candidate: seed.Candidate) {
  if (!seed.candidateStages.some((stage) => stage.id === candidate.stage)) throw teamFail(state, "Choose a hiring stage from the pipeline.")
  if (!state.jobs.some((job) => job.id === candidate.jobId)) throw teamFail(state, "Choose a job that exists.")
  if (!candidate.name?.trim()) throw teamFail(state, "Enter the candidate’s name.")
  const email = emailAddress(candidate.email ?? "")
  if (!isEmailAddress(email)) throw teamFail(state, "Enter a valid email address.")
  if (!CANDIDATE_SOURCES.includes(candidate.source)) throw teamFail(state, "Choose where the candidate came from.")
  if (state.candidates.some((row) => row.id !== candidate.id && row.jobId === candidate.jobId && emailAddress(row.email) === email)) throw teamFail(state, "{email} has already applied for this job.", { email })
  return { ...candidate, name: candidate.name.trim(), email }
}

type FeedContent = Pick<FeedEntry, "title" | "body" | "kind" | "to">
/** Only the words, kind and link of a feed post; authors, dates, comments and reactions have their own verbs. */
function feedContent(state: State, patch: Partial<FeedContent>): Partial<FeedContent> {
  const out: Partial<FeedContent> = {}
  if (patch.kind !== undefined) {
    if (!seed.feedKinds.includes(patch.kind)) throw teamFail(state, "Choose a kind of post from the list.")
    out.kind = patch.kind
  }
  if (patch.title !== undefined) {
    const title = String(patch.title).trim()
    if (!title) throw teamFail(state, "Add a headline.")
    if (title.length > 120) throw teamFail(state, "Headlines can be up to {max} characters.", { max: 120 })
    out.title = title
  }
  if (patch.body !== undefined) {
    const body = String(patch.body).trim()
    if (!body) throw teamFail(state, "Say a little more.")
    if (body.length > 2000) throw teamFail(state, "Posts can be up to {max} characters.", { max: 2000 })
    out.body = body
  }
  if ("to" in patch) {
    if (patch.to !== undefined && (typeof patch.to !== "string" || !/^\/(?!\/)/.test(patch.to))) throw teamFail(state, "Links in posts must point inside the workspace.")
    out.to = patch.to
  }
  return out
}

function checkFeedEdit(row: FeedEntry, state: State) {
  const actor = activeMember(state)
  const role = effectiveRole(state)?.id
  if (row.authorId === actor.id) return
  if ((actor.role === "owner" || actor.role === "admin") && (role === "owner" || role === "admin")) return
  throw new Error("You can only manage your own feed posts.")
}

/** Workspace storage rules. The store enforces them so every caller (a page, Ask, a script) gets the same answer. */
/** The workspace plan's storage in decimal bytes (1 GB = 1,000,000,000), the one limit every upload and the dashboards use. */
export const storageQuota = (state: State) => (state.plans.find((plan) => plan.id === state.workspacePlanId)?.storageGb ?? 0) * 1e9
export const FILE_SIZE_LIMIT = 25_000_000
export const ATTACHMENT_SIZE_LIMIT = 10_000_000
export const ATTACHMENTS_PER_TASK = 12

/** Uploaded bytes live in the browser: only blob: and data: URLs are accepted or rendered. */
export const localUrl = (url?: string) => url && /^(blob:|data:)/.test(url) ? url : undefined

/** Every stored byte counts once: workspace files plus task attachments that aren't links to a file. */
export function storedItems(state: State) {
  return [
    ...state.files.map(({ type, size }) => ({ type, size })),
    ...state.tasks.flatMap((task) => task.attachments.filter((item) => !item.fileId).map(({ type, size }) => ({ type, size }))),
  ]
}
export const storageUsed = (state: State) => storedItems(state).reduce((total, item) => total + item.size, 0)

function checkStoredBytes(state: State, items: { name: string; size: number; url?: string }[], limit: number) {
  for (const item of items) {
    if (!(item.size >= 0)) throw new Error(`${item.name} has no size.`)
    if (item.size > limit) throw new Error(`${item.name} is larger than ${limit / 1_000_000} MB.`)
    if (item.url !== undefined && !localUrl(item.url)) throw new Error(`${item.name} must be uploaded from this browser.`)
  }
  const added = items.reduce((total, item) => total + item.size, 0)
  if (storageUsed(state) + added > storageQuota(state)) throw new Error("There is not enough workspace storage for this upload.")
}

/**
 * Deleted uploads keep their blob: URL alive, because Ask's per-task Undo can bring the record back and its bytes must
 * still open. The demo keeps uploads in memory for the visit only; the browser frees every blob when the page closes.
 * With a real API, delete the stored object here (or after your undo window) instead.
 */
function releaseUrls(_state: State, _urls: (string | undefined)[]) {}

/** A board's finished stage is the column named "done", else its last column; reopening uses the first other column. */
export function completionStages(board: { columns: { id: TaskStatus }[] }) {
  const done = board.columns.find((column) => column.id === "done") ?? board.columns.at(-1)
  const open = board.columns.find((column) => column.id !== done?.id)
  if (!done || !open) throw new Error("This board needs a finished stage and an open stage.")
  return { done: done.id, open: open.id }
}

/** Exported for the store tests; pages use `useStore().actions`. */
export function createActions(apply: Apply, get: () => State) {
  return (() => {
    const language = () => feedbackLanguage(get())
    const localize = (key: Message) => t(language(), key)
    const requireRow = <T extends { id: string }>(rows: T[], id: string, label: string) =>
      findRequiredRow(rows, id, label, language())
    const toaster = {
      success: (message: string, options?: Parameters<typeof storeToaster.success>[1]) =>
        storeToaster.success(translate(language(), message), options),
    }

    function crud<K extends Collection>(key: K, domain: Domain | "feed", singular: string, prefix: string, quiet = false) {
      const write: Permission = `${domain}:write`
      const save = (type: string, id: string, edit: (row: Row<K>, state: State) => Row<K>, message?: string) => {
        let result!: Row<K>
        apply({ type: `${prefix}/${type}`, id, collection: key }, (state) => {
          const row = requireRow<Row<K>>(state[key], id, singular)
          result = { ...edit(row, state), id }
          return withRow(state, key, result)
        }, write)
        if (message) toaster.success(message)
        return result
      }
      return {
        /** `check` runs against the state being written to, so a double submit or an Ask write meets the same rule. */
        create(draft: Draft<Row<K>>, verb = "create", check?: (state: State, row: Row<K>) => void) {
          const id = draft.id ?? newId(prefix)
          const row = { ...draft, id } as Row<K>
          apply({ type: `${prefix}/${verb}`, id, collection: key }, (state) => {
            if (state[key].some((item) => item.id === id)) throw new Error(recordMessage(language(), "{record} already exists.", singular))
            check?.(state, row)
            return { ...state, [key]: [row, ...state[key]] }
          }, write)
          if (!quiet) toaster.success(recordMessage(language(), "{record} created", singular))
          return row
        },
        update(id: string, patch: Patch<Row<K>>) {
          return save("update", id, (row) => ({ ...row, ...patch }), quiet ? undefined : recordMessage(language(), "{record} saved", singular))
        },
        save,
        remove(id: string) {
          apply({ type: `${prefix}/delete`, id, collection: key }, (state) => {
            requireRow<Row<K>>(state[key], id, singular)
            return { ...state, [key]: state[key].filter((row) => row.id !== id) }
          }, write)
          toaster.success(recordMessage(language(), "{record} deleted", singular))
        },
      }
    }

    const contact = crud("contacts", "crm", "Contact", "contact")
    const company = crud("companies", "crm", "Company", "company")
    const deal = crud("deals", "crm", "Deal", "deal")
    const stage = crud("dealStages", "crm", "Deal stage", "deal-stage")
    const lead = crud("leads", "crm", "Lead", "lead")
    const activity = crud("activities", "crm", "Activity", "activity")
    const invoice = crud("invoices", "billing", "Invoice", "invoice")
    const subscription = crud("subscriptions", "billing", "Subscription", "subscription")
    const plan = crud("plans", "billing", "Plan", "plan")
    const ticket = crud("tickets", "support", "Ticket", "ticket")
    const reply = crud("savedReplies", "support", "Saved reply", "saved-reply")
    const mail = crud("mailThreads", "mail", "Conversation", "mail", true)
    const label = crud("mailLabels", "mail", "Mail label", "mail-label")
    const channel = crud("channels", "chat", "Channel", "channel")
    const dm = crud("directMessages", "chat", "Direct message", "dm", true)
    const calendar = crud("calendars", "calendar", "Calendar", "calendar")
    const event = crud("events", "calendar", "Event", "event")
    const board = crud("boards", "tasks", "Board", "board")
    const task = crud("tasks", "tasks", "Task", "task")
    const file = crud("files", "files", "File", "file")
    const folder = crud("folders", "files", "Folder", "folder")
    const note = crud("notes", "notes", "Note", "note", true)
    const job = crud("jobs", "hiring", "Job", "job")
    const candidate = crud("candidates", "hiring", "Candidate", "candidate")
    const post = crud("posts", "blog", "Post", "post")
    const feed = crud("feed", "feed", "Feed entry", "feed")
    const article = crud("articles", "support", "Help article", "article")
    const category = crud("helpCategories", "support", "Help category", "help-category")
    const faq = crud("faqs", "support", "Question", "faq")
    const notification = crud("notifications", "settings", "Notification", "notice")
    const role = crud("roles", "team", "Role", "role")
    const workspace = crud("workspaces", "settings", "Workspace", "workspace")

    const authorId = () => activeMember(get()).id
    const contactEmail = (state: State, value: string, id?: string) => {
      const email = emailAddress(value)
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.")
      if (state.contacts.some((row) => row.id !== id && emailAddress(row.email) === email)) {
        throw new Error("A contact with this email already exists.")
      }
      return email
    }
    /** A refusal in the person's language. */
    const refuse = (state: State, message: Message, values?: Record<string, string>) =>
      new Error(fill(translated(feedbackLanguage(state), message), values ?? {}))
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
    const checkCompany = (state: State, row: Pick<Company, "id" | "name" | "domain">) => {
      if (!row.name.trim()) throw refuse(state, "Enter the company's name.")
      const others = state.companies.filter((other) => other.id !== row.id)
      if (others.some((other) => same(other.name, row.name))) throw refuse(state, "A company with this name already exists.")
      if (row.domain.trim() && others.some((other) => same(other.domain, row.domain))) throw refuse(state, "Another company uses this domain.")
    }
    const checkDealTerms = (state: State, value: number, expectedCloseAt: Iso) => {
      if (!Number.isSafeInteger(value) || value < 0) throw refuse(state, "Enter a valid deal value.")
      if (value > MAX_CENTS) throw refuse(state, "Enter an amount up to $1,000,000,000.")
      if (!Number.isFinite(Date.parse(expectedCloseAt))) throw refuse(state, "Enter a valid expected close date.")
      if (isPastDay(expectedCloseAt)) throw refuse(state, "Choose today or a later date.")
    }
    const appendComment = (body: string): Comment => ({ id: newId("comment"), at: nowIso(), authorId: authorId(), body })
    const nextInvoiceNumber = () => `INV-${Math.max(1089, ...get().invoices.map((row) => Number(row.number.replace("INV-", "")) || 0)) + 1}`
    const setTwoStep = (enabled: boolean) => {
      apply({ type: "account/twoStep" }, (state) => setAccount(state, audit({ ...state.account, twoStep: enabled }, enabled ? "Two-step verification enabled" : "Two-step verification disabled", "Account settings")))
      toaster.success(enabled ? "Two-step verification enabled" : "Two-step verification disabled")
    }
    function updateMember(id: string, patch: Patch<Omit<Member, "role">>, ownProfile = false) {
      apply({ type: ownProfile ? "account/profile" : "team/update", id, collection: "team" }, (state) => {
        if (ownProfile && activeMember(state).id !== id) throw new Error("You can only update your own profile here.")
        const person = requireRow(state.team, id, "Member")
        if (!ownProfile) checkMemberAccess(state, person)
        const email = patch.email === undefined ? person.email : emailAddress(patch.email)
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.")
        if (state.team.some((member) => member.id !== id && member.email === email)) throw new Error("This email address is already in use.")
        if (person.role === "owner" && patch.status && patch.status !== "active") throw new Error("The workspace owner must stay active.")
        const passwords = { ...state.passwords }
        if (email !== person.email && person.email in passwords) {
          passwords[email] = passwords[person.email]
          delete passwords[person.email]
        }
        return { ...withRow(state, "team", { ...person, ...patch, id, role: person.role, email }), passwords }
      }, ownProfile ? undefined : "team:write")
      toaster.success(ownProfile ? "Profile saved" : "Member saved")
    }

    return {
      createContact(draft: Draft<Contact>) {
        return contact.create({ ...draft, email: contactEmail(get(), draft.email) })
      },
      updateContact(id: string, patch: Patch<Contact>) {
        return contact.save("update", id, (row, state) => ({
          ...row, ...patch, email: patch.email === undefined ? row.email : contactEmail(state, patch.email, id),
        }), "Contact saved")
      },
      /** Refuses while an open deal or a ticket names the contact (a ticket always has one). Otherwise the contact
          leaves closed deals, activities, invoices, tasks, notes and leads, which keep their other links. */
      deleteContact(id: string) {
        apply({ type: "contact/delete", id, collection: "contacts" }, (state) => {
          requireRow(state.contacts, id, "Contact")
          const open = new Set(state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
          if (state.deals.some((row) => row.contactId === id && open.has(row.stageId)) || state.tickets.some((row) => row.contactId === id)) {
            throw refuse(state, "This contact still has open deals or tickets.")
          }
          const unlink = <T extends { contactId?: string }>(rows: T[]) => rows.map((row) => row.contactId === id ? { ...row, contactId: undefined } : row)
          return {
            ...state, contacts: state.contacts.filter((row) => row.id !== id),
            deals: unlink(state.deals), activities: unlink(state.activities), invoices: unlink(state.invoices),
            tasks: unlink(state.tasks), notes: unlink(state.notes), leads: unlink(state.leads),
          }
        }, "crm:write")
        toaster.success("Contact deleted")
      },
      setContactsStatus(ids: string[], status: Contact["status"]) {
        const selected = new Set(ids)
        if (!selected.size) return
        apply({ type: "contact/bulk-status", collection: "contacts" }, (state) => {
          const contacts = state.contacts.map((row) => selected.has(row.id) ? { ...row, status } : row)
          if (state.contacts.filter((row) => selected.has(row.id)).length !== selected.size) {
            throw new Error("One or more contacts could not be found.")
          }
          return { ...state, contacts }
        }, "crm:write")
        toaster.success(status === "active" ? "Contacts activated" : "Contacts deactivated")
      },
      createCompany(draft: Draft<Company>) {
        return company.create(draft, "create", checkCompany)
      },
      updateCompany(id: string, patch: Patch<Company>) {
        return company.save("update", id, (row, state) => {
          const next = { ...row, ...patch }
          checkCompany(state, next)
          return next
        }, "Company saved")
      },
      deleteCompany(id: string) {
        apply({ type: "company/delete", id, collection: "companies" }, (state) => {
          requireRow(state.companies, id, "Company")
          if ([...state.deals, ...state.invoices, ...state.subscriptions, ...state.tickets].some((row) => row.companyId === id)) {
            throw refuse(state, "This company still has deals, invoices, subscriptions or tickets.")
          }
          const unlink = <T extends { companyId?: string }>(rows: T[]) => rows.map((row) => row.companyId === id ? { ...row, companyId: undefined } : row)
          return {
            ...state, companies: state.companies.filter((row) => row.id !== id),
            contacts: unlink(state.contacts), leads: unlink(state.leads), activities: unlink(state.activities),
            tasks: unlink(state.tasks), events: unlink(state.events),
          }
        }, "crm:write")
        toaster.success("Company deleted")
      },
      createDeal(draft: Draft<Deal>) {
        return deal.create(draft, "create", (state, row) => checkDealTerms(state, row.value, row.expectedCloseAt))
      },
      updateDeal: deal.update, deleteDeal: deal.remove,
      moveDeal(id: string, stageId: string, options?: { reason?: string }) {
        const current = requireRow(get().deals, id, "Deal")
        if (current.stageId === stageId) return current
        return deal.save("move", id, (row, state) => {
          const stage = requireRow(state.dealStages, stageId, "Stage")
          const previous = state.dealStages.find((entry) => entry.id === row.stageId)
          const reason = options?.reason?.trim() || (stage.kind === previous?.kind ? (stage.kind === "won" ? row.winReason : row.lossReason) : undefined)
          if (stage.kind !== "open" && !reason) throw new Error("Enter a reason for closing this deal.")
          return {
            ...row, stageId, probability: stage.probability,
            closedAt: stage.kind === "open" ? undefined : (stage.kind === previous?.kind ? row.closedAt : undefined) ?? nowIso(),
            winReason: stage.kind === "won" ? reason : undefined,
            lossReason: stage.kind === "lost" ? reason : undefined,
          }
        }, "Deal moved")
      },
      createDealStage: stage.create, updateDealStage: stage.update,
      deleteDealStage(id: string) {
        if (get().deals.some((row) => row.stageId === id)) throw new Error(localize("Move the deals in this stage first."))
        stage.remove(id)
      },
      createLead(draft: Draft<seed.Lead>) {
        return lead.create(draft, "create", (state, row) => {
          if (row.status !== "converted" && state.leads.some((other) => other.status !== "converted" && same(other.email, row.email))) {
            throw refuse(state, "An open lead already uses this email.")
          }
        })
      },
      updateLead: lead.update, deleteLead: lead.remove,
      qualifyLead(id: string) {
        return lead.save("qualify", id, (row) => {
          if (row.status === "converted") throw new Error("This lead has already been converted.")
          return { ...row, status: "qualified" }
        }, "Lead qualified")
      },
      convertLead(id: string, input: { dealName?: string; value: number; expectedCloseAt: Iso }) {
        let result!: { contactId: string; dealId: string }
        apply({ type: "lead/convert", id, collection: "leads" }, (state) => {
          const row = requireRow(state.leads, id, "Lead")
          if (row.status === "converted") throw refuse(state, "This lead has already been converted.")
          if (row.status !== "qualified") throw refuse(state, "Qualify this lead before converting it.")
          checkDealTerms(state, input.value, input.expectedCloseAt)
          const stage = state.dealStages.find((stage) => stage.id === "qualified") ?? state.dealStages.find((stage) => stage.kind === "open")
          if (!stage) throw refuse(state, "Create an open deal stage first.")
          const at = nowIso()
          const existingCompany = state.companies.find((org) => org.id === row.companyId || org.name.toLowerCase() === row.company.toLowerCase())
          const org: Company = existingCompany ?? {
            id: newId("company"), name: row.company, domain: row.email.split("@")[1], industry: "Healthcare",
            status: "prospect", size: 0, ownerId: row.ownerId, createdAt: at, description: "",
            address: { line1: "", city: "", postcode: "", country: "United States" },
          }
          // The same person may already be a contact: match by email first, then by name at the same company.
          const existingContact = state.contacts.find((person) => same(person.email, row.email))
            ?? state.contacts.find((person) => same(person.name, row.name) && person.companyId === org.id)
          const person: Contact = existingContact ?? {
            id: newId("contact"), name: row.name, email: row.email, title: row.title, companyId: org.id,
            ownerId: row.ownerId, status: "active", tags: [], notes: row.notes, createdAt: at,
          }
          const opportunity: Deal = {
            id: newId("deal"), name: input.dealName?.trim() || fill(translated(state.appearance.language, "{company} · Clinic rollout"), { company: org.name }),
            companyId: org.id, contactId: person.id, ownerId: row.ownerId, stageId: stage.id, probability: stage.probability,
            value: input.value, currency: "USD", createdAt: at, expectedCloseAt: input.expectedCloseAt, notes: row.notes, lineItems: [],
          }
          result = { contactId: person.id, dealId: opportunity.id }
          return {
            ...withRow(state, "leads", { ...row, ...result, status: "converted", companyId: org.id }),
            companies: existingCompany ? state.companies : [org, ...state.companies],
            contacts: existingContact ? state.contacts : [person, ...state.contacts],
            deals: [opportunity, ...state.deals],
          }
        }, "crm:write")
        toaster.success("Lead converted")
        return result
      },
      logActivity: activity.create, createActivity: activity.create, updateActivity: activity.update, deleteActivity: activity.remove,
      importContacts(rows: Omit<Contact, "id" | "createdAt">[]) {
        let contacts: Contact[] = []
        apply({ type: "contact/import", collection: "contacts" }, (state) => {
          if (!Array.isArray(rows) || rows.length > 5000) throw teamFail(state, "Import up to 5,000 contacts at a time.")
          const emails = new Set(state.contacts.map((row) => emailAddress(row.email)).filter(Boolean))
          const at = nowIso()
          contacts = rows.map((row, index): Contact => {
            const line = index + 1
            const name = typeof row.name === "string" ? row.name.trim() : ""
            const email = emailAddress(typeof row.email === "string" ? row.email : "")
            if (!name) throw teamFail(state, "Row {row} needs a name.", { row: line })
            if (!isEmailAddress(email)) throw teamFail(state, "Row {row} needs a valid email address.", { row: line })
            if (emails.has(email)) throw teamFail(state, "A contact with {email} already exists.", { email })
            if (!state.team.some((member) => member.id === row.ownerId)) throw teamFail(state, "Choose a contact owner from the team.")
            emails.add(email)
            return { ...row, name, email, status: row.status === "inactive" ? "inactive" : "active", tags: Array.isArray(row.tags) ? row.tags : [], id: newId("contact"), createdAt: at }
          })
          return { ...state, contacts: [...contacts, ...state.contacts] }
        }, "crm:write")
        toaster.success(localize("{count} contacts imported").replace("{count}", count(contacts.length, language())))
        return contacts
      },
      /** New invoices always start as drafts. Sending, paying and voiding have their own verbs. */
      createInvoice(draft: Omit<Draft<Invoice>, "number" | "subtotal" | "tax" | "total" | "status" | "paidAt" | "sentAt" | "sentTo" | "voidedAt"> & { number?: string }) {
        const state = get()
        const number = typeof draft.number === "string" && draft.number.trim() ? draft.number.trim() : nextInvoiceNumber()
        const row = {
          ...draft, id: undefined, number, status: "draft" as const, paidAt: undefined, sentAt: undefined, sentTo: undefined, voidedAt: undefined,
          ...seed.invoiceTotals(draft.lineItems ?? [], draft.taxRate, draft.discount),
        }
        checkInvoice(state, row)
        return invoice.create(row)
      },
      /** Edits the bill itself. Status, number, payment and id are left to the dedicated verbs. */
      updateInvoice(id: string, patch: Partial<Pick<Invoice, (typeof INVOICE_FIELDS)[number]>>) {
        return invoice.save("update", id, (row, state) => {
          if (row.status === "paid" || row.status === "void") throw fail(state, "Paid and void invoices can’t be edited. Void an unpaid invoice to cancel it.")
          const next = { ...row, ...pick<Invoice, (typeof INVOICE_FIELDS)[number]>(patch, INVOICE_FIELDS) }
          checkInvoice(state, next)
          const status = row.status === "draft" ? row.status : next.dueAt.slice(0, 10) < seed.iso(seed.NOW).slice(0, 10) ? "overdue" : "sent"
          return { ...next, status, ...seed.invoiceTotals(next.lineItems, next.taxRate, next.discount) }
        }, storeText(feedbackLanguage(get()), "Invoice saved"))
      },
      deleteInvoice(id: string) {
        const state = get()
        const row = requireRow(state.invoices, id, "Invoice")
        if (row.status === "paid" || row.status === "void") throw fail(state, "Paid and void invoices are kept for the record and can’t be deleted.")
        invoice.remove(id)
      },
      duplicateInvoice(id: string) {
        const original = requireRow(get().invoices, id, "Invoice")
        const issuedAt = nowIso()
        return invoice.create({
          ...original, id: undefined, number: nextInvoiceNumber(), issuedAt, dueAt: seed.iso(Date.parse(issuedAt) + 14 * seed.DAY), status: "draft",
          paidAt: undefined, sentAt: undefined, sentTo: undefined, voidedAt: undefined, lineItems: original.lineItems.map((row) => ({ ...row, id: newId("invoice-line") })),
        }, "duplicate")
      },
      sendInvoice(id: string, recipient?: string) {
        return invoice.save("send", id, (row, state) => {
          if (row.status === "paid" || row.status === "void") throw new Error("Only unpaid invoices can be sent.")
          const sentTo = recipient === undefined ? row.sentTo ?? state.contacts.find((contact) => contact.id === row.contactId)?.email : emailAddress(recipient)
          if (recipient !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sentTo ?? "")) throw new Error("Enter a valid email address.")
          return { ...row, status: row.dueAt.slice(0, 10) < seed.iso(seed.NOW).slice(0, 10) ? "overdue" : "sent", sentAt: nowIso(), sentTo }
        }, "Invoice sent")
      },
      markInvoicePaid(id: string) {
        return invoice.save("pay", id, (row) => {
          if (row.status === "void" || row.status === "draft") throw new Error("Send this invoice before marking it paid.")
          return { ...row, status: "paid", paidAt: row.paidAt ?? nowIso() }
        }, "Invoice marked paid")
      },
      voidInvoice(id: string) {
        return invoice.save("void", id, (row) => {
          if (row.status === "paid") throw new Error("A paid invoice cannot be voided.")
          return { ...row, status: "void", voidedAt: row.voidedAt ?? nowIso() }
        }, "Invoice voided")
      },
      createPlan: plan.create, updatePlan: plan.update,
      deletePlan(id: string) {
        const state = get()
        if (state.workspacePlanId === id || state.subscriptions.some((row) => row.planId === id)) throw new Error(localize("This plan is still in use."))
        plan.remove(id)
      },
      /** Starts active or in a trial. MRR comes from the plan, never from the caller. */
      createSubscription(draft: Omit<Draft<Subscription>, "mrr" | "endedAt">) {
        const state = get()
        const status = draft.status ?? "active"
        if (status !== "active" && status !== "trialing") throw fail(state, "New subscriptions start active or in a trial.")
        requireRow(state.companies, draft.companyId, "Company")
        const plan = requireRow(state.plans, draft.planId, "Plan")
        const interval = draft.interval === "yearly" ? "yearly" : "monthly"
        if (!(Number.isInteger(draft.seats) && draft.seats >= 1 && draft.seats <= plan.seats)) throw fail(state, "Enter between 1 and {seats} seats.", { seats: plan.seats })
        return subscription.create({ ...draft, id: undefined, status, interval, mrr: seed.monthlyPlanRevenue(plan, interval), endedAt: undefined })
      },
      /** Customer, seats and renewal date. Status and MRR only change through the plan, pause, resume and cancel verbs. */
      updateSubscription(id: string, patch: Partial<Pick<Subscription, (typeof SUBSCRIPTION_FIELDS)[number]>>) {
        return subscription.save("update", id, (row, state) => {
          if (row.status === "canceled") throw fail(state, "Canceled subscriptions can’t be changed.")
          const next = { ...row, ...pick<Subscription, (typeof SUBSCRIPTION_FIELDS)[number]>(patch, SUBSCRIPTION_FIELDS) }
          requireRow(state.companies, next.companyId, "Company")
          const plan = requireRow(state.plans, next.planId, "Plan")
          if (!(Number.isInteger(next.seats) && next.seats >= 1 && next.seats <= plan.seats)) throw fail(state, "Enter between 1 and {seats} seats.", { seats: plan.seats })
          return next
        }, storeText(feedbackLanguage(get()), "Subscription saved"))
      },
      deleteSubscription: subscription.remove,
      changeSubscriptionPlan(id: string, planId: string, interval?: Subscription["interval"]) {
        return subscription.save("plan", id, (row, state) => {
          if (row.status === "canceled") throw new Error("Canceled subscriptions cannot change plans.")
          const plan = requireRow(state.plans, planId, "Plan")
          const cycle = interval ?? row.interval
          return { ...row, planId, interval: cycle, seats: Math.min(plan.seats, row.seats), mrr: seed.monthlyPlanRevenue(plan, cycle) }
        }, "Subscription plan changed")
      },
      pauseSubscription(id: string) {
        return subscription.save("pause", id, (row) => {
          if (row.status === "canceled") throw fail(get(), "Canceled subscriptions can’t be paused.")
          if (row.status !== "active") throw new Error("Only active subscriptions can be paused.")
          return { ...row, status: "paused" }
        }, "Subscription paused")
      },
      resumeSubscription(id: string) {
        return subscription.save("resume", id, (row) => {
          if (row.status === "canceled") throw fail(get(), "Canceled subscriptions can’t be resumed. Start a new subscription instead.")
          if (row.status !== "paused") throw new Error("Only paused subscriptions can be resumed.")
          return { ...row, status: "active", endedAt: undefined }
        }, "Subscription resumed")
      },
      cancelSubscription(id: string) {
        return subscription.save("cancel", id, (row) => {
          if (row.status === "canceled") throw new Error("This subscription is already canceled.")
          return { ...row, status: "canceled", endedAt: nowIso() }
        }, "Subscription canceled")
      },
      setMrrHistory(history: seed.MrrMonth[]) {
        apply({ type: "mrr/history" }, (state) => ({ ...state, mrrHistory: [...history].sort((a, b) => a.month.localeCompare(b.month)) }), "billing:write")
      },
      setAnalytics(analytics: seed.Analytics) {
        apply({ type: "analytics/set" }, (state) => ({ ...state, analytics }), "dashboard:write")
      },
      createTicket: ticket.create, deleteTicket: ticket.remove,
      /** Subject, priority, channel, tags and customer fields. Status, assignee, replies and merges have their own verbs. */
      updateTicket(id: string, patch: Partial<Pick<Ticket, (typeof TICKET_FIELDS)[number]>>) {
        return ticket.save("update", id, (row, state) => {
          checkTicketOpen(state, row)
          return { ...row, ...pick<Ticket, (typeof TICKET_FIELDS)[number]>(patch, TICKET_FIELDS), updatedAt: seed.iso(ticketNow()) }
        }, storeText(feedbackLanguage(get()), "Ticket saved"))
      },
      assignTicket(id: string, assigneeId?: string) {
        return ticket.save("assign", id, (row, state) => {
          checkTicketOpen(state, row)
          if (assigneeId) requireRow(state.team, assigneeId, "Assignee")
          return { ...row, assigneeId, updatedAt: seed.iso(ticketNow()) }
        }, assigneeId ? "Ticket assigned" : "Ticket unassigned")
      },
      setTicketStatus(id: string, status: Ticket["status"]) {
        return ticket.save("status", id, (row, state) => {
          checkTicketOpen(state, row)
          const at = seed.iso(ticketNow())
          return { ...row, status, updatedAt: at, resolvedAt: resolvedFor(row, status, at) }
        }, "Ticket status updated")
      },
      /** Replies or adds an internal note. A macro passes `status` to move the ticket in the same write;
          an internal note never changes the status. Closed tickets take notes but not replies. */
      replyToTicket(id: string, body: string, options: { internal?: boolean; attachments?: Attachment[]; status?: Ticket["status"] } = {}) {
        const internal = options.internal === true
        const message = { ...appendComment(body), at: seed.iso(ticketNow()), internal, attachments: options.attachments ?? [] }
        const status = internal ? undefined : options.status
        return ticket.save("reply", id, (row, state) => {
          checkTicketOpen(state, row)
          if (!internal && row.status === "closed") throw fail(state, "Reopen this ticket before replying.")
          return {
            ...row, messages: [...row.messages, message], updatedAt: message.at, firstResponseAt: row.firstResponseAt ?? (internal ? undefined : message.at),
            ...(status && status !== row.status ? { status, resolvedAt: resolvedFor(row, status, message.at) } : {}),
          }
        }, internal ? "Internal note added" : "Reply sent")
      },
      mergeTickets(fromId: string, intoId: string) {
        apply({ type: "ticket/merge", id: fromId, collection: "tickets" }, (state) => {
          if (fromId === intoId) throw fail(state, "Choose a different ticket.")
          const from = requireRow(state.tickets, fromId, "Source ticket")
          const into = requireRow(state.tickets, intoId, "Destination ticket")
          if (from.mergedIntoId || into.mergedIntoId) throw fail(state, "Choose tickets that haven’t already been merged.")
          if (into.status === "closed") throw fail(state, "Choose a destination ticket that isn’t closed.")
          const at = seed.iso(ticketNow())
          const firstResponseAt = [from.firstResponseAt, into.firstResponseAt].filter((value): value is Iso => !!value).sort()[0]
          return { ...state, tickets: state.tickets.map((row) => {
            if (row.id === fromId) return { ...row, status: "closed", mergedIntoId: intoId, resolvedAt: at, updatedAt: at }
            if (row.id === intoId) return { ...row, updatedAt: at, firstResponseAt, messages: [...into.messages, ...from.messages].sort((a, b) => a.at.localeCompare(b.at)) }
            return row
          }) }
        }, "support:write")
        toaster.success("Tickets merged")
      },
      createSavedReply: reply.create, updateSavedReply: reply.update, deleteSavedReply: reply.remove,
      createMailThread: mail.create, updateMailThread: mail.update, deleteMailThread: mail.remove,
      createMailLabel: label.create, updateMailLabel: label.update,
      deleteMailLabel(id: string) {
        apply({ type: "mail-label/delete", id, collection: "mailLabels" }, (state) => {
          requireRow(state.mailLabels, id, "Label")
          return { ...state, mailLabels: state.mailLabels.filter((row) => row.id !== id), mailThreads: state.mailThreads.map((row) => ({ ...row, labelIds: row.labelIds.filter((labelId) => labelId !== id) })) }
        }, "mail:write")
        toaster.success("Label deleted")
      },
      sendMail(draft: {
        threadId?: string; to: string[]; cc?: string[]; bcc?: string[]; subject: string;
        body: string; attachments?: Attachment[]; labelIds?: string[]; draft?: boolean;
      }) {
        const from = activeMember(get()).email
        const message: MailMessage = {
          id: newId("mail-message"), from, to: draft.to, cc: draft.cc ?? [], bcc: draft.bcc ?? [],
          at: nowIso(), body: draft.body, attachments: draft.attachments ?? [],
        }
        const id = draft.threadId ?? newId("mail")
        const participants = [from, ...message.to, ...message.cc, ...message.bcc].filter(Boolean)
        apply({ type: draft.draft ? "mail/draft" : "mail/send", id, collection: "mailThreads" }, (state) => {
          const thread = state.mailThreads.find((row) => row.id === id)
          if (draft.threadId && !thread) throw new Error("This conversation no longer exists.")
          if (thread) requireMailbox(state, [id])
          const previousParticipants = thread?.folder === "drafts" ? [] : thread?.participants ?? []
          const row: MailThread = {
            id, subject: draft.subject, participants: [...new Set([...participants, ...previousParticipants])],
            folder: draft.draft ? "drafts" : thread && thread.folder !== "drafts" ? thread.folder : "sent",
            labelIds: draft.labelIds ?? thread?.labelIds ?? [], starred: thread?.starred ?? false, unread: false,
            updatedAt: message.at,
            messages: thread && thread.folder !== "drafts" ? [...thread.messages, message] : [message],
          }
          return { ...state, mailThreads: [row, ...state.mailThreads.filter((item) => item.id !== id)] }
        }, "mail:write")
        toaster.success(draft.draft ? "Draft saved" : "Message sent")
        return id
      },
      moveMail(ids: string | string[], folder: Exclude<MailFolderId, "starred">) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/move", collection: "mailThreads" }, (state) => {
          requireMailbox(state, selected)
          return { ...state, mailThreads: state.mailThreads.map((row) => selected.has(row.id) ? { ...row, folder } : row) }
        }, "mail:write")
        toaster.success(folder === "trash" ? "Moved to trash" : "Mail moved")
      },
      markMailRead(ids: string | string[], read = true) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/read", collection: "mailThreads" }, (state) => {
          requireMailbox(state, selected)
          return { ...state, mailThreads: state.mailThreads.map((row) => selected.has(row.id) && row.unread === read ? { ...row, unread: !read } : row) }
        }, "mail:read")
      },
      starMail(id: string, starred: boolean) {
        return mail.save("star", id, (row, state) => {
          requireMailbox(state, [id])
          return { ...row, starred }
        })
      },
      labelMail(ids: string | string[], labelIds: string[], mode: "replace" | "add" | "remove" = "replace") {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/label", collection: "mailThreads" }, (state) => {
          requireMailbox(state, selected)
          for (const id of labelIds) requireRow(state.mailLabels, id, "Label")
          const labels = new Set(labelIds)
          return { ...state, mailThreads: state.mailThreads.map((row) => {
            if (!selected.has(row.id)) return row
            if (mode === "remove") return { ...row, labelIds: row.labelIds.filter((id) => !labels.has(id)) }
            return { ...row, labelIds: mode === "add" ? [...new Set([...row.labelIds, ...labels])] : [...labels] }
          }) }
        }, "mail:write")
        toaster.success("Labels saved")
      },
      deleteMail(ids: string | string[]) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/delete", collection: "mailThreads" }, (state) => {
          requireMailbox(state, selected)
          return { ...state, mailThreads: state.mailThreads.filter((item) => !selected.has(item.id)) }
        }, "mail:write")
        toaster.success("Mail deleted")
      },
      createChannel: channel.create, updateChannel: channel.update, deleteChannel: channel.remove,
      createDirectMessage: dm.create, updateDirectMessage: dm.update, deleteDirectMessage: dm.remove,
      startDirectMessage(otherId: string) {
        const state = get()
        const member = requireRow(state.team, otherId, "Member")
        const actor = activeMember(state)
        if (member.id === actor.id) throw scopeError(state, "Choose a teammate other than yourself.")
        if (member.status !== "active") throw scopeError(state, "This teammate can’t receive messages.")
        const existing = state.directMessages.find((row) => row.memberIds.length === 2 && row.memberIds.includes(otherId) && row.memberIds.includes(actor.id))
        return (existing ?? dm.create({ name: member.name, memberIds: [actor.id, otherId], messages: [], unread: 0 })).id
      },
      postMessage(conversationId: string, body: string, options: { attachments?: Attachment[]; replyToId?: string } = {}) {
        const key = get().channels.some((row) => row.id === conversationId) ? "channels" : "directMessages"
        const message: ChatMessage = { id: newId("chat-message"), authorId: authorId(), body, at: nowIso(), reactions: [], attachments: options.attachments ?? [], replyToId: options.replyToId }
        apply({ type: "chat/post", id: conversationId, collection: key }, (state) => {
          const row = requireRow(state[key], conversationId, "Conversation")
          if (!row.memberIds.includes(message.authorId)) throw new Error("Join this conversation to send a message.")
          if (options.replyToId) requireRow(row.messages, options.replyToId, "Message")
          return withRow(state, key, { ...row, messages: [...row.messages, message] })
        }, "chat:write")
        return message
      },
      editMessage(conversationId: string, messageId: string, body: string) {
        const key = get().channels.some((row) => row.id === conversationId) ? "channels" : "directMessages"
        apply({ type: "chat/edit", id: messageId, collection: key }, (state) => {
          const row = requireRow(state[key], conversationId, "Conversation")
          const message = requireRow(row.messages, messageId, "Message")
          if (message.authorId !== activeMember(state).id) throw new Error("You can only edit messages you sent.")
          return withRow(state, key, { ...row, messages: row.messages.map((item) => item.id === messageId ? { ...item, body, editedAt: nowIso() } : item) })
        }, "chat:write")
      },
      deleteMessage(conversationId: string, messageId: string) {
        const key = get().channels.some((row) => row.id === conversationId) ? "channels" : "directMessages"
        apply({ type: "chat/delete", id: messageId, collection: key }, (state) => {
          const row = requireRow(state[key], conversationId, "Conversation")
          const message = requireRow(row.messages, messageId, "Message")
          if (message.authorId !== activeMember(state).id) throw new Error("You can only delete messages you sent.")
          const messages = row.messages.filter((item) => item.id !== messageId).map((item) =>
            item.replyToId === messageId ? { ...item, replyToId: undefined, replyToDeleted: true } : item
          )
          return withRow(state, key, { ...row, messages })
        }, "chat:write")
      },
      reactToMessage(conversationId: string, messageId: string, emoji: string) {
        const key = get().channels.some((row) => row.id === conversationId) ? "channels" : "directMessages"
        const memberId = authorId()
        apply({ type: "chat/react", id: messageId, collection: key }, (state) => {
          const row = requireRow(state[key], conversationId, "Conversation")
          if (!row.memberIds.includes(memberId)) throw new Error("Join this conversation to react.")
          const message = requireRow(row.messages, messageId, "Message")
          // Chips keep their place; a new emoji goes at the end and an emptied one drops out.
          const existing = message.reactions.some((reaction) => reaction.emoji === emoji)
          const reactions = existing
            ? message.reactions.flatMap((reaction) => {
              if (reaction.emoji !== emoji) return [reaction]
              const next = reaction.memberIds.includes(memberId) ? reaction.memberIds.filter((id) => id !== memberId) : [...reaction.memberIds, memberId]
              return next.length ? [{ ...reaction, memberIds: next }] : []
            })
            : [...message.reactions, { emoji, memberIds: [memberId] }]
          return withRow(state, key, { ...row, messages: row.messages.map((item) => item.id === messageId ? { ...item, reactions } : item) })
        }, "chat:write")
      },
      readConversation(id: string) {
        const key = get().channels.some((row) => row.id === id) ? "channels" : "directMessages"
        apply({ type: "chat/read", id, collection: key }, (state) => {
          const row = requireRow(state[key], id, "Conversation")
          requireMembership(state, row)
          return row.unread ? withRow(state, key, { ...row, unread: 0, lastReadAt: nowIso() }) : state
        }, "chat:read")
      },
      createCalendar: calendar.create, updateCalendar: calendar.update,
      deleteCalendar(id: string) {
        if (get().events.some((row) => row.calendarId === id)) throw new Error(localize("Move this calendar’s events before deleting it."))
        calendar.remove(id)
      },
      createEvent: event.create, updateEvent: event.update, deleteEvent: event.remove,
      moveEvent(id: string, start: Iso, end: Iso, calendarId?: string) {
        return event.save("move", id, (row, state) => {
          if (calendarId) requireRow(state.calendars, calendarId, "Calendar")
          if (!(Date.parse(start) < Date.parse(end))) throw new Error("The event has to end after it starts.")
          return { ...row, start, end, calendarId: calendarId ?? row.calendarId }
        })
      },
      createProject(draft: Draft<seed.Project>, verb = "create") {
        const id = draft.id ?? newId("project")
        const row = { ...draft, id }
        const boardId = `board-${id}`
        const folderId = `folder-${id}`
        apply({ type: `project/${verb}`, id, collection: "projects" }, (state) => {
          if (state.projects.some((item) => item.id === id) ||
            state.boards.some((item) => item.id === boardId) ||
            state.folders.some((item) => item.id === folderId)) {
            throw new Error("Project already exists.")
          }
          return {
            ...state,
            projects: [row, ...state.projects],
            boards: [{ id: boardId, title: row.name, projectId: id, columns: seed.boardColumns, createdAt: row.createdAt }, ...state.boards],
            folders: [{ id: folderId, name: row.name, projectId: id, ownerId: row.leadId, createdAt: row.createdAt }, ...state.folders],
          }
        }, "projects:write")
        toaster.success("Project created")
        return row
      },
      /* A rename carries to the project's board and root folder while they still share its name. */
      updateProject(id: string, patch: Patch<seed.Project>) {
        let result!: seed.Project
        apply({ type: "project/update", id, collection: "projects" }, (state) => {
          const before = requireRow(state.projects, id, "Project")
          result = { ...before, ...patch, id }
          const name = result.name
          const renamed = name !== before.name
          return {
            ...state,
            projects: state.projects.map((row) => row.id === id ? result : row),
            boards: renamed ? state.boards.map((row) => row.projectId === id && row.title === before.name ? { ...row, title: name } : row) : state.boards,
            folders: renamed ? state.folders.map((row) => row.projectId === id && !row.parentId && row.name === before.name ? { ...row, name } : row) : state.folders,
          }
        }, "projects:write")
        toaster.success("Project saved")
        return result
      },
      /* The project's own board and root folder go with it, so they must be empty first. */
      deleteProject(id: string) {
        apply({ type: "project/delete", id, collection: "projects" }, (state) => {
          requireRow(state.projects, id, "Project")
          const boards = state.boards.filter((row) => row.projectId === id)
          const roots = state.folders.filter((row) => row.projectId === id && !row.parentId)
          if (boards.some((board) => state.tasks.some((row) => row.boardId === board.id))) {
            throw new Error("Move or delete this project’s tasks before deleting it.")
          }
          if (roots.some((folder) => state.files.some((row) => row.folderId === folder.id) || state.folders.some((row) => row.parentId === folder.id))) {
            throw new Error("Empty this project’s folder before deleting it.")
          }
          const gone = new Set([...boards, ...roots].map((row) => row.id))
          const unlink = <T extends { projectId?: string }>(rows: T[]) => rows.map((row) => row.projectId === id ? { ...row, projectId: undefined } : row)
          return {
            ...state, projects: state.projects.filter((row) => row.id !== id),
            boards: state.boards.filter((row) => !gone.has(row.id)), folders: unlink(state.folders.filter((row) => !gone.has(row.id))),
            tasks: unlink(state.tasks), files: unlink(state.files), notes: unlink(state.notes),
          }
        }, "projects:write")
        toaster.success("Project deleted")
      },
      createBoard: board.create, updateBoard: board.update,
      deleteBoard(id: string) {
        if (get().tasks.some((row) => row.boardId === id)) throw new Error(localize("Move this board’s tasks before deleting it."))
        board.remove(id)
      },
      createTask(draft: Draft<seed.Task>, verb?: string) {
        checkStoredBytes(get(), draft.attachments.filter((item) => !item.fileId), ATTACHMENT_SIZE_LIMIT)
        return task.create(draft, verb)
      },
      updateTask(id: string, patch: Patch<seed.Task>) {
        const before = requireRow(get().tasks, id, "Task")
        if (patch.attachments) {
          const added = patch.attachments.filter((item) => !item.fileId && !before.attachments.some((old) => old.id === item.id))
          if (patch.attachments.length > ATTACHMENTS_PER_TASK) throw new Error(`A task can hold up to ${ATTACHMENTS_PER_TASK} attachments.`)
          checkStoredBytes(get(), added, ATTACHMENT_SIZE_LIMIT)
        }
        const result = task.update(id, patch)
        if (patch.attachments) releaseUrls(get(), before.attachments.map((item) => item.url))
        return result
      },
      removeTaskAttachment(id: string, attachmentId: string) {
        const before = requireRow(get().tasks, id, "Task")
        const attachment = requireRow(before.attachments, attachmentId, "Attachment")
        const result = task.save("detach", id, (row) => ({ ...row, attachments: row.attachments.filter((item) => item.id !== attachmentId) }), "Attachment removed")
        releaseUrls(get(), [attachment.url])
        return result
      },
      deleteTask(id: string) {
        const before = requireRow(get().tasks, id, "Task")
        task.remove(id)
        releaseUrls(get(), before.attachments.map((item) => item.url))
      },
      moveTask(id: string, status: TaskStatus, position?: number, boardId?: string) {
        return task.save("move", id, (row, state) => {
          const board = requireRow(state.boards, boardId ?? row.boardId, "Board")
          if (!board.columns.some((column) => column.id === status)) throw new Error("This stage is not available on the board.")
          return {
            ...row, boardId: board.id, projectId: board.projectId, status, position: position ?? row.position,
            completedAt: status === "done" ? row.completedAt ?? nowIso() : undefined,
          }
        })
      },
      setTaskCompleted(id: string, done: boolean) {
        return task.save("complete", id, (row, state) => {
          const stages = completionStages(requireRow(state.boards, row.boardId, "Board"))
          if (done ? row.status === stages.done : row.status !== stages.done) return row
          return { ...row, status: done ? stages.done : stages.open, completedAt: done ? row.completedAt ?? nowIso() : undefined }
        }, done ? "Task completed" : "Task reopened")
      },
      setTaskChecklistItem(id: string, itemId: string, done: boolean) {
        return task.save("checklist", id, (row) => ({ ...row, checklist: row.checklist.map((item) => item.id === itemId ? { ...item, done } : item) }))
      },
      addTaskComment(id: string, body: string) {
        const comment = appendComment(body)
        return task.save("comment", id, (row) => ({ ...row, comments: [...row.comments, comment] }), "Comment added")
      },
      createFolder: folder.create, updateFolder: folder.update,
      deleteFolder(id: string) {
        if (get().folders.some((row) => row.parentId === id) || get().files.some((row) => row.folderId === id)) throw new Error(localize("Empty this folder before deleting it."))
        folder.remove(id)
      },
      /* A folder takes its new parent's project, and so does everything inside it. */
      moveFolder(id: string, parentId?: string) {
        apply({ type: "folder/move", id, collection: "folders" }, (state) => {
          requireRow(state.folders, id, "Folder")
          let ancestor = parentId
          const visited = new Set([id])
          while (ancestor) {
            if (visited.has(ancestor)) throw new Error("A folder can’t be moved into itself or one of its children.")
            visited.add(ancestor)
            ancestor = requireRow(state.folders, ancestor, "Folder").parentId
          }
          const projectId = parentId ? requireRow(state.folders, parentId, "Folder").projectId : undefined
          const inside = new Set([id])
          for (let grew = true; grew;) {
            grew = false
            for (const row of state.folders) if (row.parentId && inside.has(row.parentId) && !inside.has(row.id)) { inside.add(row.id); grew = true }
          }
          return {
            ...state,
            folders: state.folders.map((row) => row.id === id ? { ...row, parentId, projectId } : inside.has(row.id) ? { ...row, projectId } : row),
            files: state.files.map((row) => row.folderId && inside.has(row.folderId) ? { ...row, projectId } : row),
          }
        }, "files:write")
        toaster.success("Folder moved")
        return requireRow(get().folders, id, "Folder")
      },
      uploadFile(draft: Pick<WorkspaceFile, "name" | "type" | "size" | "folderId" | "projectId" | "url">) {
        const state = get()
        checkStoredBytes(state, [draft], FILE_SIZE_LIMIT)
        const folder = draft.folderId ? requireRow(state.folders, draft.folderId, "Folder") : undefined
        const at = nowIso()
        return file.create({ ...draft, projectId: folder ? folder.projectId : undefined, type: draft.type || "application/octet-stream", createdAt: at, updatedAt: at, ownerId: authorId(), sharedWith: [] }, "upload")
      },
      updateFile: file.update,
      deleteFile(id: string) {
        const before = requireRow(get().files, id, "File")
        file.remove(id)
        releaseUrls(get(), [before.url])
      },
      renameFile(id: string, name: string) {
        return file.save("rename", id, (row) => ({ ...row, name, updatedAt: nowIso() }), "File renamed")
      },
      moveFile(id: string, folderId?: string) {
        return file.save("move", id, (row, state) => {
          const folder = folderId ? requireRow(state.folders, folderId, "Folder") : undefined
          return { ...row, folderId, projectId: folder ? folder.projectId : undefined, updatedAt: nowIso() }
        }, "File moved")
      },
      shareFile(id: string, sharedWith: WorkspaceFile["sharedWith"]) {
        return file.save("share", id, (row, state) => {
          for (const share of sharedWith) requireRow(state.team, share.memberId, "Member")
          return { ...row, sharedWith, updatedAt: nowIso() }
        }, "Sharing updated")
      },
      createNote: note.create,
      updateNote(id: string, patch: Patch<seed.Note>) {
        return note.update(id, { ...patch, updatedAt: nowIso() })
      },
      deleteNote: note.remove,
      createJob(draft: Omit<seed.Job, "id">) {
        const id = newId("job")
        let row!: seed.Job
        apply({ type: "job/create", id, collection: "jobs" }, (state) => {
          row = checkJob(state, { ...draft, id, title: draft.title?.trim() })
          return { ...state, jobs: [row, ...state.jobs] }
        }, "hiring:write")
        toaster.success("Job created")
        return row
      },
      updateJob(id: string, patch: Partial<Omit<seed.Job, "id" | "createdAt">>) {
        return job.save("update", id, (row, state) => checkJob(state, { ...row, ...patch, id, createdAt: row.createdAt, updatedAt: nowIso() }), "Job saved")
      },
      deleteJob(id: string) {
        if (get().candidates.some((row) => row.jobId === id)) throw new Error(localize("Close the job to retain its candidates’ records."))
        job.remove(id)
      },
      createCandidate(draft: Omit<seed.Candidate, "id">) {
        const id = newId("candidate")
        let row!: seed.Candidate
        apply({ type: "candidate/create", id, collection: "candidates" }, (state) => {
          const at = nowIso()
          row = checkCandidate(state, { ...draft, id, appliedAt: draft.appliedAt ?? at, updatedAt: at, notes: draft.notes ?? "", attachments: draft.attachments ?? [] })
          return { ...state, candidates: [row, ...state.candidates] }
        }, "hiring:write")
        toaster.success("Candidate created")
        return row
      },
      updateCandidate(id: string, patch: Partial<Omit<seed.Candidate, "id" | "appliedAt">>) {
        return candidate.save("update", id, (row, state) => checkCandidate(state, { ...row, ...patch, id, appliedAt: row.appliedAt, updatedAt: nowIso() }), "Candidate saved")
      },
      deleteCandidate: candidate.remove,
      moveCandidate(id: string, stage: seed.CandidateStage) {
        return candidate.save("move", id, (row, state) => checkCandidate(state, { ...row, stage, updatedAt: nowIso() }), "Candidate moved")
      },
      /** Always a draft by the signed-in member; publishPost puts it live or on the schedule. */
      createPost(draft: Omit<PostContent, "slug"> & { slug?: string }) {
        const id = newId("post")
        let row!: seed.Post
        apply({ type: "post/create", id, collection: "posts" }, (state) => {
          const content = postContent(state, { title: draft.title, excerpt: draft.excerpt, body: draft.body, tags: draft.tags ?? [], slug: draft.slug || `post-${id.slice(-8)}` }, id)
          if (!content.title || !content.excerpt || content.body === undefined) throw teamFail(state, "Enter a title.")
          const at = nowIso()
          row = {
            id, title: content.title, excerpt: content.excerpt, body: content.body, tags: content.tags ?? [], slug: content.slug!,
            authorId: activeMember(state).id, status: "draft", createdAt: at, updatedAt: at, publishedAt: undefined, scheduledAt: undefined,
          }
          return { ...state, posts: [row, ...state.posts] }
        }, "blog:write")
        toaster.success("Post created")
        return row
      },
      updatePost(id: string, patch: Partial<PostContent>) {
        return post.save("update", id, (row, state) => ({ ...row, ...postContent(state, patch, id), updatedAt: nowIso() }), "Post saved")
      },
      deletePost: post.remove,
      /** Publishes now, or schedules when given a future time. Edits to the writing can ride along in the same write. */
      publishPost(id: string, scheduledAt?: Iso, content?: Partial<PostContent>) {
        return post.save("publish", id, (row, state) => {
          const next = { ...row, ...(content ? postContent(state, content, id) : {}), updatedAt: nowIso() }
          if (scheduledAt !== undefined) {
            if (!isFuture(scheduledAt)) throw teamFail(state, "Choose a time in the future.")
            if (row.status === "published") throw teamFail(state, "Unpublish this post before scheduling it.")
            return { ...next, status: "scheduled", scheduledAt: seed.iso(Date.parse(scheduledAt)), publishedAt: undefined }
          }
          return { ...next, status: "published", scheduledAt: undefined, publishedAt: row.status === "published" && row.publishedAt ? row.publishedAt : nowIso() }
        }, scheduledAt ? "Post scheduled" : "Post published")
      },
      unpublishPost(id: string) {
        return post.save("unpublish", id, (row) => ({ ...row, status: "draft", publishedAt: undefined, scheduledAt: undefined, updatedAt: nowIso() }), "Post unpublished")
      },
      createFeedEntry(draft: FeedContent) {
        const id = newId("feed")
        let row!: FeedEntry
        apply({ type: "feed/create", id, collection: "feed" }, (state) => {
          const content = feedContent(state, { title: draft.title ?? "", body: draft.body ?? "", kind: draft.kind ?? "update", to: draft.to })
          row = { id, title: content.title!, body: content.body!, kind: content.kind!, to: content.to, at: nowIso(), authorId: activeMember(state).id, comments: [], reactions: [] }
          return { ...state, feed: [row, ...state.feed] }
        }, "feed:write")
        toaster.success("Feed entry created")
        return row
      },
      updateFeedEntry(id: string, patch: Partial<FeedContent>) {
        return feed.save("update", id, (row, state) => {
          checkFeedEdit(row, state)
          return { ...row, ...feedContent(state, patch) }
        }, "Feed entry saved")
      },
      deleteFeedEntry(id: string) {
        apply({ type: "feed/delete", id, collection: "feed" }, (state) => {
          checkFeedEdit(requireRow(state.feed, id, "Feed entry"), state)
          return { ...state, feed: state.feed.filter((row) => row.id !== id) }
        }, "feed:write")
        toaster.success("Feed entry deleted")
      },
      commentOnFeed(id: string, body: string) {
        const text = typeof body === "string" ? body.trim() : ""
        return feed.save("comment", id, (row, state) => {
          if (!text) throw teamFail(state, "Write a comment first.")
          if (text.length > 1000) throw teamFail(state, "Comments can be up to {max} characters.", { max: 1000 })
          return { ...row, comments: [...row.comments, appendComment(text)] }
        }, "Comment added")
      },
      /** Toggles the member's reaction. Chips always sit in the order of the reaction list, so a toggle never moves one. */
      reactToFeed(id: string, emoji: string) {
        return feed.save("react", id, (row, state) => {
          if (!seed.feedReactions.includes(emoji)) throw teamFail(state, "React with one of the listed emojis.")
          const memberId = activeMember(state).id
          const existing = row.reactions.find((reaction) => reaction.emoji === emoji)
          const reactions = existing
            ? row.reactions.map((reaction) => reaction.emoji !== emoji ? reaction : {
              emoji, memberIds: reaction.memberIds.includes(memberId) ? reaction.memberIds.filter((member) => member !== memberId) : [...reaction.memberIds, memberId],
            }).filter((reaction) => reaction.memberIds.length > 0)
            : [...row.reactions, { emoji, memberIds: [memberId] }]
          const place = (value: string) => seed.feedReactions.indexOf(value)
          return { ...row, reactions: reactions.sort((a, b) => place(a.emoji) - place(b.emoji)) }
        })
      },
      createArticle: article.create, updateArticle: article.update, deleteArticle: article.remove,
      voteOnArticle(id: string, helpful: boolean) {
        apply({ type: "article/vote", id, collection: "articles" }, (state) => {
          const row = requireRow(state.articles, id, "Article")
          if (!row.published) throw new Error("This article is no longer available.")
          const previous = state.articleVotes[id]
          if (previous === helpful) return state
          return {
            ...withRow(state, "articles", {
              ...row,
              helpful: row.helpful + Number(helpful) - Number(previous === true),
              unhelpful: row.unhelpful + Number(!helpful) - Number(previous === false),
            }),
            articleVotes: { ...state.articleVotes, [id]: helpful },
          }
        })
      },
      sendSupportRequest(draft: Omit<SupportRequest, "id" | "createdAt">) {
        const name = draft.name.trim()
        const email = emailAddress(draft.email)
        const subject = draft.subject.trim()
        const message = draft.message.trim()
        if (!name || !subject || !message) throw new Error("Complete every field before sending.")
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.")
        if (name.length > 100 || email.length > 254 || subject.length > 120 || message.length > 2000) {
          throw new Error("Shorten your request and try again.")
        }
        const source: SupportRequest["source"] = draft.source === "public" ? "public" : "admin"
        const request: SupportRequest = { id: newId("request"), name, email, subject, message, source, createdAt: nowIso() }
        apply({ type: "support/request", id: request.id }, (state) => ({
          ...state, supportRequests: [request, ...state.supportRequests],
        }))
        return request
      },
      createHelpCategory: category.create, updateHelpCategory: category.update,
      deleteHelpCategory(id: string) {
        if (get().articles.some((row) => row.categoryId === id) || get().faqs.some((row) => row.categoryId === id)) throw new Error(localize("Move the articles and questions in this category first."))
        category.remove(id)
      },
      createFaq: faq.create, updateFaq: faq.update, deleteFaq: faq.remove,
      createNotification: notification.create, updateNotification: notification.update, deleteNotification: notification.remove,
      markNotificationsRead(ids: string[] | "all" = "all") {
        apply({ type: "notifications/read" }, (state) => ({
          ...state, notifications: state.notifications.map((row) => !row.read && (ids === "all" || ids.includes(row.id)) ? { ...row, read: true } : row),
        }))
      },
      createMember(draft: Invite & { title?: string; department?: string; status?: Member["status"] }) {
        let member!: Member
        apply({ type: "team/create", collection: "team" }, (state) => {
          checkAssignableRole(state, draft.role)
          checkSeats(state, 1)
          const status = draft.status ?? "active"
          member = { ...memberDraft(state, draft, status), title: draft.title ?? "", department: draft.department, emailVerifiedAt: status === "active" ? nowIso() : undefined }
          return { ...state, team: [...state.team, member] }
        }, "team:write")
        toaster.success("Member created")
        return member
      },
      updateMember,
      updateProfile(patch: Pick<Patch<Member>, "name" | "email" | "title" | "phone" | "bio" | "timezone" | "avatar">) {
        return updateMember(authorId(), patch, true)
      },
      inviteMember(email: string, role: RoleId, name?: string) {
        let member!: Member
        apply({ type: "team/invite", collection: "team" }, (state) => {
          checkAssignableRole(state, role)
          checkSeats(state, 1)
          member = memberDraft(state, { email, role, name }, "invited")
          return { ...state, team: [...state.team, member] }
        }, "team:write")
        toaster.success("Invitation sent", { description: member.email })
        return member.id
      },
      importMembers(rows: Invite[]) {
        if (!rows.length) return []
        let members!: Member[]
        apply({ type: "team/import", collection: "team" }, (state) => {
          checkSeats(state, rows.length)
          const emails = new Set<string>()
          members = rows.map((row) => {
            checkAssignableRole(state, row.role)
            const member = memberDraft(state, row, "invited")
            if (emails.has(member.email)) throw new Error(localize("{email} appears more than once in this import.").replace("{email}", () => member.email))
            emails.add(member.email)
            return member
          })
          return { ...state, team: [...state.team, ...members] }
        }, "team:write")
        toaster.success(localize(members.length === 1 ? "{count} member invited" : "{count} members invited").replace("{count}", count(members.length, language())))
        return members
      },
      changeRole(id: string, roleId: RoleId) {
        apply({ type: "team/role", id, collection: "team" }, (state) => {
          const member = requireRow(state.team, id, "Member")
          if (member.role === "owner") throw new Error("The workspace owner’s role can’t be changed.")
          checkMemberAccess(state, member)
          checkAssignableRole(state, roleId)
          return withRow(state, "team", { ...member, role: roleId })
        }, "team:write")
        toaster.success("Role changed")
      },
      removeMember(id: string) {
        apply({ type: "team/remove", id, collection: "team" }, (state) => {
          const member = requireRow(state.team, id, "Member")
          if (member.role === "owner" || id === state.session?.memberId) throw new Error("The workspace owner and current account can’t be removed.")
          checkMemberAccess(state, member)
          const accounts = { ...state.accounts }
          delete accounts[member.id]
          const passwords = { ...state.passwords }
          delete passwords[member.email]
          // Owned and assigned records move to the person who removed the member, area by area. The remover
          // must be able to edit every area that has something to move; otherwise nothing changes.
          // Authored history (messages, posts, notes, events created) keeps its author id.
          const to = activeMember(state).id
          const owns = (rows: { ownerId?: string }[]) => rows.some((row) => row.ownerId === id)
          const takeover: [StoreMessage, Domain, boolean][] = [
            ["CRM", "crm", owns(state.contacts) || owns(state.companies) || owns(state.deals) || owns(state.leads) || owns(state.activities)],
            ["Support", "support", state.tickets.some((row) => row.assigneeId === id)],
            ["Hiring", "hiring", state.jobs.some((row) => row.hiringManagerId === id)],
            ["Projects", "projects", state.projects.some((row) => row.leadId === id || row.memberIds.includes(id))],
            ["Tasks", "tasks", state.tasks.some((row) => row.assigneeIds.includes(id))],
            ["Files", "files", owns(state.folders) || owns(state.files)],
            ["Calendar", "calendar", owns(state.calendars)],
          ]
          const missing = takeover.filter(([, domain, needed]) => needed && !can(state, `${domain}:write`)).map(([area]) => storeText(feedbackLanguage(state), area))
          if (missing.length) throw fail(state, "You can’t take over their {areas} records. Ask someone who can edit {areas} to remove {name}.", { areas: missing.join(", "), name: member.name })
          const swap = (value: string) => value === id ? to : value
          const swapAll = (ids: string[]) => [...new Set(ids.map(swap))]
          const leave = <T extends { memberIds: string[] }>(row: T) => row.memberIds.includes(id) ? { ...row, memberIds: row.memberIds.filter((member) => member !== id) } : row
          return {
            ...state, accounts, passwords,
            lastMemberId: state.lastMemberId === id ? to : state.lastMemberId,
            team: state.team.filter((row) => row.id !== id),
            channels: state.channels.map(leave),
            directMessages: state.directMessages.map(leave).filter((row) => row.memberIds.length >= 2),
            events: state.events.map((row) => row.attendeeIds.includes(id) ? { ...row, attendeeIds: row.attendeeIds.filter((member) => member !== id) } : row),
            contacts: state.contacts.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            companies: state.companies.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            deals: state.deals.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            leads: state.leads.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            activities: state.activities.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            tickets: state.tickets.map((row) => row.assigneeId === id ? { ...row, assigneeId: to } : row),
            jobs: state.jobs.map((row) => row.hiringManagerId === id ? { ...row, hiringManagerId: to } : row),
            projects: state.projects.map((row) => row.leadId === id || row.memberIds.includes(id) ? { ...row, leadId: swap(row.leadId), memberIds: swapAll(row.memberIds) } : row),
            tasks: state.tasks.map((row) => row.assigneeIds.includes(id) ? { ...row, assigneeIds: swapAll(row.assigneeIds) } : row),
            folders: state.folders.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
            files: state.files.map((row) => {
              if (row.ownerId !== id && !row.sharedWith.some((share) => share.memberId === id)) return row
              const ownerId = swap(row.ownerId)
              return { ...row, ownerId, sharedWith: row.sharedWith.filter((share) => share.memberId !== id && share.memberId !== ownerId) }
            }),
            calendars: state.calendars.map((row) => row.ownerId === id ? { ...row, ownerId: to } : row),
          }
        }, "team:write")
        toaster.success(storeText(feedbackLanguage(get()), "Member removed. Their records moved to you."))
      },
      createRole(draft: Omit<Draft<seed.Role>, "builtIn">) {
        const state = get()
        const permissions = Array.isArray(draft.permissions) ? draft.permissions : []
        if (permissions.some((permission) => !can(state, permission))) throw new Error(localize("You can only grant access you have."))
        const name = checkRoleName(state, draft.name)
        return role.create({ id: draft.id, name, description: typeof draft.description === "string" ? draft.description : "", permissions, builtIn: false })
      },
      /** Name, description and permissions only, and only for roles whose access the actor already holds. */
      updateRole(id: RoleId, patch: Partial<Pick<seed.Role, (typeof ROLE_FIELDS)[number]>>) {
        return role.save("update", id, (row, state) => {
          if (row.id === "owner" || row.id === "admin") throw new Error("This role is required to manage access.")
          checkGrantable(state, row)
          const next = { ...row, ...pick<seed.Role, (typeof ROLE_FIELDS)[number]>(patch, ROLE_FIELDS), id: row.id, builtIn: row.builtIn }
          if (next.permissions.some((permission) => !can(state, permission))) throw new Error("You can only grant access you have.")
          return Object.hasOwn(patch, "name") ? { ...next, name: checkRoleName(state, next.name, row.id) } : next
        }, "Role saved")
      },
      duplicateRole(id: RoleId, name?: string) {
        const state = get()
        const source = requireRow(state.roles, id, "Role")
        if (source.permissions.some((permission) => !can(state, permission))) throw new Error(localize("You can only grant access you have."))
        let copy = name
        if (copy === undefined) {
          copy = `${source.name} copy`
          for (let n = 2; state.roles.some((row) => row.name.toLowerCase() === copy!.toLowerCase()); n++) copy = `${source.name} copy ${n}`
        }
        return role.create({ name: checkRoleName(state, copy), description: source.description, permissions: source.permissions, builtIn: false }, "duplicate")
      },
      deleteRole(id: RoleId) {
        const state = get()
        const row = requireRow(state.roles, id, "Role")
        if (row.builtIn || state.team.some((member) => member.role === id)) throw new Error(localize("Choose a custom role with no members assigned."))
        checkGrantable(state, row)
        apply({ type: "role/delete", id, collection: "roles" }, (state) => ({
          ...state, roles: state.roles.filter((row) => row.id !== id), viewAs: state.viewAs === id ? null : state.viewAs,
        }), "team:write")
        toaster.success("Role deleted")
      },
      setViewAs(id: RoleId | null) {
        apply({ type: "view-as/set" }, (state) => {
          activeMember(state)
          if (id) requireRow(state.roles, id, "Role")
          return { ...state, viewAs: id }
        })
      },
      createWorkspace: workspace.create, updateWorkspace: workspace.update,
      deleteWorkspace(id: string) {
        if (id === get().workspace) throw new Error(localize("Switch workspaces before deleting this one."))
        workspace.remove(id)
      },
      switchWorkspace(id: string) {
        if (id === get().workspace) return
        apply({ type: "workspace/switch", id }, (state) => {
          const workspace = requireRow(state.workspaces, id, "Workspace")
          return { ...state, workspace: workspace.id, settings: { ...state.settings, name: workspace.name } }
        })
      },
      updateSettings(patch: Partial<WorkspaceSettings>) {
        apply({ type: "settings/update" }, (state) => {
          const settings = { ...state.settings, ...patch, address: { ...state.settings.address, ...patch.address } }
          settings.name = String(settings.name ?? "").trim()
          settings.email = emailAddress(String(settings.email ?? ""))
          if (!settings.name) throw teamFail(state, "Enter the workspace name.")
          if (!isEmailAddress(settings.email)) throw teamFail(state, "Enter a valid email address.")
          return { ...state, settings, workspaces: state.workspaces.map((row) => row.id === state.workspace ? { ...row, name: settings.name } : row) }
        }, "settings:write")
        toaster.success("Workspace settings saved")
      },
      changePlan(planId: string) {
        apply({ type: "plan/change", id: planId, collection: "plans" }, (state) => {
          const plan = requireRow(state.plans, planId, "Plan")
          if (plan.seats < state.team.length) throw teamFail(state, "Choose a plan with enough seats for the team.")
          if (plan.storageGb * 1e9 < storageUsed(state)) throw teamFail(state, "Choose a plan with enough storage for your files.")
          const workspaces = state.workspaces.map((row) => row.id === state.workspace ? { ...row, plan: plan.name } : row)
          return { ...state, workspacePlanId: plan.id, workspaces }
        }, "billing:write")
        toaster.success("Workspace plan changed")
      },
      checkoutPlan(planId: string, interval: Subscription["interval"]) {
        /* Continue the same receipt series as the sample billing history. */
        const year = nowIso().slice(2, 4)
        const series = new RegExp(`^LK-${year}-([0-9]+)$`)
        const taken = get().billingHistory.map((row) => Number(row.id.match(series)?.[1] ?? 0))
        const id = `LK-${year}-${String(Math.max(0, ...taken) + 1).padStart(2, "0")}`
        let receipt!: seed.BillingReceipt
        apply({ type: "billing/checkout", id, collection: "billingHistory" }, (state) => {
          const plan = requireRow(state.plans, planId, "Plan")
          if (plan.seats < state.team.length) throw new Error("Choose a plan with enough seats for the team.")
          if (interval !== "monthly" && interval !== "yearly") throw new Error("Choose a billing cycle.")
          receipt = { id, date: nowIso(), amount: interval === "yearly" ? plan.yearlyPrice : plan.price, status: "paid", planId }
          return {
            ...state,
            workspacePlanId: planId,
            workspacePlanInterval: interval,
            workspaces: state.workspaces.map((row) => row.id === state.workspace ? { ...row, plan: plan.name } : row),
            billingHistory: [receipt, ...state.billingHistory],
          }
        }, "billing:write")
        return receipt
      },
      addPaymentMethod(draft: Pick<PaymentMethod, "brand" | "last4" | "expiry">) {
        const id = newId("payment")
        apply({ type: "payment/create", id, collection: "paymentMethods" }, (state) => {
          if (!/^\d{4}$/.test(draft.last4) || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(draft.expiry)) throw new Error("Check the card details.")
          const method = { ...draft, id, primary: !state.paymentMethods.length }
          return { ...state, paymentMethods: [...state.paymentMethods, method] }
        }, "billing:write")
        toaster.success("Payment method added")
        return id
      },
      setPrimaryPaymentMethod(id: string) {
        apply({ type: "payment/primary", id, collection: "paymentMethods" }, (state) => {
          requireRow(state.paymentMethods, id, "Payment method")
          return { ...state, paymentMethods: state.paymentMethods.map((row) => ({ ...row, primary: row.id === id })) }
        }, "billing:write")
        toaster.success("Default payment method updated")
      },
      removePaymentMethod(id: string) {
        apply({ type: "payment/delete", id, collection: "paymentMethods" }, (state) => {
          const removed = requireRow(state.paymentMethods, id, "Payment method")
          if (state.paymentMethods.length < 2) throw new Error("Keep at least one payment method on file.")
          return {
            ...state, paymentMethods: state.paymentMethods.filter((row) => row.id !== id).map((row, i) => removed.primary && i === 0 ? { ...row, primary: true } : row),
          }
        }, "billing:write")
        toaster.success("Payment method removed")
      },
      setIntegration(id: string, connected: boolean, account?: string) {
        apply({ type: "integration/set", id, collection: "integrations" }, (state) => {
          const row = requireRow(state.integrations, id, "Connection")
          return withRow(state, "integrations", { ...row, connected, account: connected ? account : undefined })
        }, "settings:write")
        toaster.success(connected ? "Connection added" : "Connection removed")
      },
      createApiKey(draft: { name: string; scopes: ApiScope[] }) {
        const name = draft.name.trim()
        if (!name || !draft.scopes.length || draft.scopes.some((scope) => !seed.API_SCOPES.includes(scope))) throw new Error(localize("Enter a name and select at least one valid scope."))
        const token = `lk_demo_${crypto.randomUUID().replaceAll("-", "")}`
        const row: seed.ApiKey = { id: newId("key"), name, prefix: token.slice(0, 12), scopes: [...new Set(draft.scopes)], createdAt: nowIso() }
        apply({ type: "api-key/create", id: row.id, collection: "apiKeys" }, (state) => ({ ...state, apiKeys: [row, ...state.apiKeys] }), "settings:write")
        toaster.success("API key created")
        return { ...row, token }
      },
      revokeApiKey(id: string) {
        apply({ type: "api-key/revoke", id, collection: "apiKeys" }, (state) => {
          const row = requireRow(state.apiKeys, id, "API key")
          return withRow(state, "apiKeys", { ...row, revokedAt: row.revokedAt ?? nowIso() })
        }, "settings:write")
        toaster.success("API key revoked")
      },
      setNotificationPreference(event: NotificationEvent, channel: NotificationChannel, enabled: boolean) {
        apply({ type: "account/notifications" }, (state) => setAccount(state, {
          ...state.account, notifications: { ...state.account.notifications, [event]: { ...state.account.notifications[event], [channel]: enabled } },
        }))
      },
      setTwoStep,
      revokeSession(id: string) {
        apply({ type: "account/revoke-session", id }, (state) => {
          const session = requireRow(state.account.sessions, id, "Session")
          if (session.current) throw new Error("Sign out to end this session.")
          return setAccount(state, audit({ ...state.account, sessions: state.account.sessions.filter((row) => row.id !== id) }, "Session signed out", session.device))
        })
        toaster.success("Session signed out")
      },
      registerMember(draft: { name: string; email: string; password: string }) {
        let member!: Member
        apply({ type: "team/register", collection: "team" }, (state) => {
          checkSeats(state, 1)
          member = memberDraft(state, { ...draft, role: "member" }, "unverified")
          return { ...state, team: [...state.team, member], passwords: { ...state.passwords, [member.email]: draft.password } }
        })
        return member
      },
      verifyEmail(id: string) {
        apply({ type: "account/verify-email", id }, (state) => {
          const member = requireRow(state.team, id, "Member")
          if (member.status !== "unverified") throw new Error("This verification link has already been used.")
          return signedIn(state, { ...member, status: "active", emailVerifiedAt: nowIso() })
        })
      },
      setPassword(email: string, password: string) {
        apply({ type: "account/password" }, (state) => {
          const normalized = emailAddress(email)
          const member = state.team.find((person) => person.email === normalized && person.status === "active")
          if (!member) throw new Error("This account is unavailable.")
          const account = audit(state.accounts[member.id] ?? seed.defaultAccount(), "Password changed", "Account security")
          return setAccount({ ...state, passwords: { ...state.passwords, [normalized]: password } }, account, member.id)
        })
      },
      signIn(id: string) {
        apply({ type: "session/signIn", id }, (state) => {
          const member = requireRow(state.team, id, "Member")
          if (member.status !== "active") throw new Error("Activate this account before signing in.")
          return signedIn(state, member)
        })
        toaster.success(localize("Welcome back, {name}").replace("{name}", () => me(get())?.name.split(" ")[0] ?? ""))
      },
      signOut() {
        apply({ type: "session/signOut" }, (state) => {
          if (!state.session) return state
          const account = audit({ ...state.account, sessions: state.account.sessions.filter((row) => !row.current) }, "Signed out", "This device")
          return { ...setAccount(state, account, state.session.memberId), session: null, viewAs: null }
        })
        toaster.success("Signed out")
      },
      lockSession() {
        apply({ type: "session/lock" }, (state) => state.session ? { ...state, session: { ...state.session, locked: true } } : state)
      },
      unlockSession() {
        apply({ type: "session/unlock" }, (state) => state.session ? { ...state, session: { ...state.session, locked: false } } : state)
      },
      setAppearance(patch: Partial<Appearance>) {
        apply({ type: "appearance/set" }, (state) => {
          const appearance = { ...state.appearance, ...patch }
          if (patch.language === "ar" && !patch.dir) appearance.dir = "rtl"
          else if (patch.language && patch.language !== state.appearance.language && !patch.dir) appearance.dir = "ltr"
          if ((Object.keys(appearance) as (keyof Appearance)[]).every((key) => appearance[key] === state.appearance[key])) return state
          return { ...state, appearance }
        })
      },
      setPeriod(period: Period) {
        apply({ type: "period/set" }, (state) => state.period === period ? state : { ...state, period })
      },
    }
  })()
}

export type Actions = ReturnType<typeof createActions>
type Store = {
  state: State
  actions: Actions
  checkpoint(): StoreCheckpoint
  restore(checkpoint: StoreCheckpoint, expected?: StoreCheckpoint): void
  editedSince(checkpoint: StoreCheckpoint): boolean
  subscribeAskWrites(listener: (write: StoreWrite) => void): () => void
  setFeedbackLanguage(read: () => Language): void
}

const storeKey: InjectionKey<Store> = Symbol("frontdesk-store")

/** The store's logic without a framework: one immutable state, one transition per write. */
export function createStore(): Omit<Store, "state"> & { get(): State; onChange(listener: (state: State) => void): void } {
  let latest = { state: initialState(), edits: 0 }
  let readFeedbackLanguage = () => latest.state.appearance.language
  const readLanguage = () => readFeedbackLanguage()
  feedbackLanguages.set(latest.state, readLanguage)
  const listeners = new Set<(write: StoreWrite) => void>()
  let changed: (state: State) => void = () => {}
  const get = () => latest.state
  const apply: Apply = (action, update, permission) => {
    const before = latest
    const language = feedbackLanguage(before.state)
    if (permission && !can(before.state, permission)) throw new Error(t(language, "Your role does not have permission to make this change."))
    let origin: ReturnType<typeof checkStoreWrite>
    let next: State
    try {
      origin = checkStoreWrite(currentAgentSource(), action.type)
      next = update(before.state)
    } catch (error) {
      if (error instanceof Error) error.message = translate(language, error.message)
      throw error
    }
    if (next === before.state) return
    feedbackLanguages.set(next, readLanguage)
    latest = { state: next, edits: before.edits + (origin.ask ? 0 : 1) }
    changed(next)
    if (origin.ask && action.type !== "period/set") {
      for (const listener of listeners) listener({ action, state: next, confirmation: origin.confirmation })
    }
  }
  const actions = createActions(apply, get)
  const checkpoint = () => latest
  const editedSince = (checkpoint: StoreCheckpoint) => checkpoint.edits !== latest.edits
  const restore = (checkpoint: StoreCheckpoint, expected = checkpoint) => {
    if (editedSince(expected) || !sameRestoreScope(checkpoint.state, get())) {
      throw new Error(t(feedbackLanguage(get()), "The workspace changed after this task."))
    }
    apply({ type: "store/restore" }, (state) => ({
      ...checkpoint.state, appearance: state.appearance, session: state.session, lastMemberId: state.lastMemberId,
      workspace: state.workspace, viewAs: state.viewAs, period: state.period,
    }))
  }
  const subscribeAskWrites = (listener: (write: StoreWrite) => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }
  return {
    get, actions, checkpoint, restore, editedSince, subscribeAskWrites,
    onChange: (listener) => { changed = listener },
    setFeedbackLanguage: (read) => { readFeedbackLanguage = read },
  }
}

/** One store per mounted Frontdesk. `state` is reactive at the top level; each write replaces the keys it changed. */
export function provideStore() {
  const store = createStore()
  const state = shallowReactive({ ...store.get() })
  store.onChange((next) => {
    for (const key of Object.keys(next) as (keyof State)[]) {
      if (state[key] !== next[key]) (state as Record<keyof State, unknown>)[key] = next[key]
    }
  })
  const value: Store = { state, actions: store.actions, checkpoint: store.checkpoint, restore: store.restore, editedSince: store.editedSince, subscribeAskWrites: store.subscribeAskWrites, setFeedbackLanguage: store.setFeedbackLanguage }
  provide(storeKey, value)
  return value
}

export function useStore() {
  const store = inject(storeKey)
  if (!store) throw new Error("useStore must be used inside <Frontdesk>.")
  return store
}

/** Route appearance supplies presentation and feedback while the store keeps the saved preferences. */
export function provideStoreAppearance(appearance: () => Appearance) {
  const store = useStore()
  store.setFeedbackLanguage(() => appearance().language)
  const state = new Proxy(store.state, {
    get(target, key, receiver) {
      return key === "appearance" ? appearance() : Reflect.get(target, key, receiver)
    },
  })
  provide(storeKey, { ...store, state })
}
