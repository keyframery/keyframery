"use client"

/* Larkspur's state lasts for the preview session. Writes run through a named action, a permission
   check and one synchronous transition. A real backend can replace an action's implementation
   without changing the page that calls it. */

import * as React from "react"

import { createToaster } from "@/components/ui/toast"

import { checkStoreWrite, currentAgentSource } from "./agent"
import * as seed from "./data"
import { translate } from "./i18n"
import type { TeamStoreMessage } from "./team-strings"
import type {
  Account, AccountSession, ApiScope, Attachment, ChatMessage, Comment, Company, Contact,
  Deal, Domain, FeedEntry, Invoice, Iso, Language, MailFolderId, MailMessage, MailThread, Member,
  NotificationChannel, NotificationEvent, PaymentMethod, Permission, RoleId, Subscription, TaskStatus,
  Ticket, WorkspaceFile, WorkspaceSettings,
} from "./data"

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
}

export const initialState = (): State => ({
  ...collections,
  settings: seed.settings,
  workspace: seed.workspaces[0].id,
  workspacePlanId: seed.workspacePlanId,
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

export const toaster = createToaster()

/** The mutation descriptor Ask records. The action body is synchronous and never escapes the store. */
export type Action = { type: string; id?: string; collection?: Collection }
export type StoreCheckpoint = { state: State; edits: number }
export type StoreWrite = { action: Action; state: State; confirmation?: string }
type Apply = (action: Action, update: (state: State) => State, permission?: Permission) => void

const nowIso = () => seed.iso(Math.max(Date.now(), seed.NOW))
const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`
const emailAddress = (email: string) => email.trim().toLowerCase()
const activeMember = (state: State) => {
  const member = me(state)
  if (!member || state.session?.locked) throw new Error("Sign in to make this change.")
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

function requireRow<T extends { id: string }>(rows: T[], id: string, label: string): T {
  const row = rows.find((entry) => entry.id === id)
  if (!row) throw new Error(`${label} could not be found.`)
  return row
}

function withRow<K extends Collection>(state: State, key: K, row: Row<K>) {
  return { ...state, [key]: state[key].map((entry) => entry.id === row.id ? row : entry) }
}

function memberDraft(state: State, candidate: { email: string; role: RoleId; name?: string }, status: Member["status"]): Member {
  const email = emailAddress(candidate.email)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.")
  if (state.team.some((member) => member.email === email)) throw new Error(`${email} already belongs to a workspace member.`)
  requireRow(state.roles, candidate.role, "Role")
  return { id: newId("user"), email, name: candidate.name?.trim() || email.split("@")[0], role: candidate.role, status, title: "", lastActive: nowIso() }
}

type Invite = { email: string; role: RoleId; name?: string }

function checkAssignableRole(state: State, roleId: RoleId) {
  if (roleId === "owner") throw new Error("The owner role can’t be assigned.")
  const role = requireRow(state.roles, roleId, "Role")
  if (role.permissions.some((permission) => !can(state, permission))) throw new Error("You can only assign access you have.")
}

function checkMemberAccess(state: State, member: Member) {
  if (member.role === "owner" && state.session?.memberId === member.id) return
  checkAssignableRole(state, member.role)
}

function checkSeats(state: State, seatsAdded: number) {
  const plan = requireRow(state.plans, state.workspacePlanId, "Workspace plan")
  if (state.team.length + seatsAdded > plan.seats) throw new Error("The workspace has reached its plan’s seat limit.")
}

/** A store error in the reader's language, so Ask, agents and the page all show the same text. */
const teamFail = (state: State, key: TeamStoreMessage, vars: Record<string, string | number> = {}) =>
  new Error(translate(state.appearance.language, key).replace(/\{(\w+)\}/g, (match, name: string) => name in vars ? String(vars[name]) : match))

const isEmailAddress = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const isFuture = (at: string) => Number.isFinite(Date.parse(at)) && Date.parse(at) > Math.max(Date.now(), seed.NOW)
export const storageBytes = (state: State) => state.files.reduce((total, file) => total + file.size, 0)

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

function useActions(apply: Apply, get: () => State) {
  return React.useMemo(() => {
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
        create(draft: Draft<Row<K>>, verb = "create") {
          const id = draft.id ?? newId(prefix)
          const row = { ...draft, id } as Row<K>
          apply({ type: `${prefix}/${verb}`, id, collection: key }, (state) => {
            if (state[key].some((item) => item.id === id)) throw new Error(`${singular} already exists.`)
            return { ...state, [key]: [row, ...state[key]] }
          }, write)
          if (!quiet) toaster.success(`${singular} created`)
          return row
        },
        update(id: string, patch: Patch<Row<K>>) {
          return save("update", id, (row) => ({ ...row, ...patch }), quiet ? undefined : `${singular} saved`)
        },
        save,
        remove(id: string) {
          apply({ type: `${prefix}/delete`, id, collection: key }, (state) => {
            requireRow<Row<K>>(state[key], id, singular)
            return { ...state, [key]: state[key].filter((row) => row.id !== id) }
          }, write)
          toaster.success(`${singular} deleted`)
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
    const project = crud("projects", "projects", "Project", "project")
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
      createContact: contact.create, updateContact: contact.update, deleteContact: contact.remove,
      createCompany: company.create, updateCompany: company.update, deleteCompany(id: string) {
        apply({ type: "company/delete", id, collection: "companies" }, (state) => {
          requireRow(state.companies, id, "Company")
          if ([...state.deals, ...state.invoices, ...state.subscriptions, ...state.tickets].some((row) => row.companyId === id)) {
            throw new Error("This company still has deals, invoices, subscriptions or tickets.")
          }
          return {
            ...state, companies: state.companies.filter((row) => row.id !== id),
            contacts: state.contacts.map((row) => row.companyId === id ? { ...row, companyId: undefined } : row),
            leads: state.leads.map((row) => row.companyId === id ? { ...row, companyId: undefined } : row),
          }
        }, "crm:write")
        toaster.success("Company deleted")
      },
      createDeal: deal.create, updateDeal: deal.update, deleteDeal: deal.remove,
      moveDeal(id: string, stageId: string, options?: { reason?: string }) {
        return deal.save("move", id, (row, state) => {
          const stage = requireRow(state.dealStages, stageId, "Stage")
          return { ...row, stageId, probability: stage.probability, closedAt: stage.kind === "open" ? undefined : row.closedAt ?? nowIso(), lossReason: stage.kind === "lost" ? options?.reason : undefined }
        }, "Deal moved")
      },
      createDealStage: stage.create, updateDealStage: stage.update,
      deleteDealStage(id: string) {
        if (get().deals.some((row) => row.stageId === id)) throw new Error("Move the deals in this stage first.")
        stage.remove(id)
      },
      createLead: lead.create, updateLead: lead.update, deleteLead: lead.remove,
      qualifyLead(id: string) {
        return lead.save("qualify", id, (row) => ({ ...row, status: "qualified" }), "Lead qualified")
      },
      convertLead(id: string, input: { dealName?: string; value: number; expectedCloseAt: Iso }) {
        let result!: { contactId: string; dealId: string }
        apply({ type: "lead/convert", id, collection: "leads" }, (state) => {
          const row = requireRow(state.leads, id, "Lead")
          if (row.status === "converted") throw new Error("This lead has already been converted.")
          const stage = state.dealStages.find((stage) => stage.id === "qualified") ?? state.dealStages.find((stage) => stage.kind === "open")
          if (!stage) throw new Error("Create an open deal stage first.")
          const at = nowIso()
          const existingCompany = state.companies.find((org) => org.id === row.companyId || org.name.toLowerCase() === row.company.toLowerCase())
          const org: Company = existingCompany ?? {
            id: newId("company"), name: row.company, domain: row.email.split("@")[1], industry: "Healthcare",
            status: "prospect", size: 0, ownerId: row.ownerId, createdAt: at, description: "",
            address: { line1: "", city: "", postcode: "", country: "United States" },
          }
          const existingContact = state.contacts.find((person) => person.email.toLowerCase() === row.email.toLowerCase())
          const person: Contact = existingContact ?? {
            id: newId("contact"), name: row.name, email: row.email, title: row.title, companyId: org.id,
            ownerId: row.ownerId, status: "active", tags: [], notes: row.notes, createdAt: at,
          }
          const opportunity: Deal = {
            id: newId("deal"), name: input.dealName?.trim() || `${org.name} · Clinic rollout`,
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
        toaster.success(`${contacts.length} contacts imported`)
        return contacts
      },
      createInvoice(draft: Omit<Draft<Invoice>, "number" | "subtotal" | "tax" | "total"> & { number?: string }) {
        const number = draft.number ?? nextInvoiceNumber()
        return invoice.create({ ...draft, ...seed.invoiceTotals(draft.lineItems, draft.taxRate, draft.discount), number })
      },
      updateInvoice(id: string, patch: Patch<Invoice>) {
        return invoice.save("update", id, (row) => {
          const next = { ...row, ...patch }
          return { ...next, ...seed.invoiceTotals(next.lineItems, next.taxRate, next.discount) }
        }, "Invoice saved")
      },
      deleteInvoice: invoice.remove,
      duplicateInvoice(id: string) {
        const original = requireRow(get().invoices, id, "Invoice")
        const issuedAt = nowIso()
        return invoice.create({
          ...original, id: undefined, number: nextInvoiceNumber(), issuedAt, dueAt: seed.iso(Date.parse(issuedAt) + 14 * seed.DAY), status: "draft",
          paidAt: undefined, sentAt: undefined, voidedAt: undefined, lineItems: original.lineItems.map((row) => ({ ...row, id: newId("invoice-line") })),
        }, "duplicate")
      },
      sendInvoice(id: string) {
        return invoice.save("send", id, (row) => {
          if (row.status === "paid" || row.status === "void") throw new Error("Only unpaid invoices can be sent.")
          return { ...row, status: Date.parse(row.dueAt) < seed.NOW ? "overdue" : "sent", sentAt: nowIso() }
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
        if (state.workspacePlanId === id || state.subscriptions.some((row) => row.planId === id)) throw new Error("This plan is still in use.")
        plan.remove(id)
      },
      createSubscription: subscription.create, updateSubscription: subscription.update, deleteSubscription: subscription.remove,
      changeSubscriptionPlan(id: string, planId: string, interval?: Subscription["interval"]) {
        return subscription.save("plan", id, (row, state) => {
          const plan = requireRow(state.plans, planId, "Plan")
          const cycle = interval ?? row.interval
          return { ...row, planId, interval: cycle, seats: Math.min(plan.seats, row.seats), mrr: cycle === "yearly" ? Math.round(plan.yearlyPrice / 12) : plan.price }
        }, "Subscription plan changed")
      },
      pauseSubscription(id: string) {
        return subscription.save("pause", id, (row) => ({ ...row, status: "paused" }), "Subscription paused")
      },
      resumeSubscription(id: string) {
        return subscription.save("resume", id, (row) => ({ ...row, status: "active", endedAt: undefined }), "Subscription resumed")
      },
      cancelSubscription(id: string) {
        return subscription.save("cancel", id, (row) => ({ ...row, status: "canceled", endedAt: row.endedAt ?? nowIso() }), "Subscription canceled")
      },
      setMrrHistory(history: seed.MrrMonth[]) {
        apply({ type: "mrr/history" }, (state) => ({ ...state, mrrHistory: [...history].sort((a, b) => a.month.localeCompare(b.month)) }), "billing:write")
      },
      setAnalytics(analytics: seed.Analytics) {
        apply({ type: "analytics/set" }, (state) => ({ ...state, analytics }), "dashboard:write")
      },
      createTicket: ticket.create, updateTicket: ticket.update, deleteTicket: ticket.remove,
      assignTicket(id: string, assigneeId?: string) {
        return ticket.save("assign", id, (row, state) => {
          if (assigneeId) requireRow(state.team, assigneeId, "Assignee")
          return { ...row, assigneeId, updatedAt: nowIso() }
        }, assigneeId ? "Ticket assigned" : "Ticket unassigned")
      },
      setTicketStatus(id: string, status: Ticket["status"]) {
        return ticket.save("status", id, (row) => ({ ...row, status, updatedAt: nowIso(), resolvedAt: status === "closed" || status === "resolved" ? row.resolvedAt ?? nowIso() : undefined }), "Ticket status updated")
      },
      replyToTicket(id: string, body: string, options: { internal?: boolean; attachments?: Attachment[] } = {}) {
        const message = { ...appendComment(body), internal: options.internal ?? false, attachments: options.attachments ?? [] }
        return ticket.save("reply", id, (row) => ({ ...row, messages: [...row.messages, message], updatedAt: message.at, firstResponseAt: row.firstResponseAt ?? (message.internal ? undefined : message.at) }), message.internal ? "Internal note added" : "Reply sent")
      },
      mergeTickets(fromId: string, intoId: string) {
        apply({ type: "ticket/merge", id: fromId, collection: "tickets" }, (state) => {
          if (fromId === intoId) throw new Error("Choose a different ticket.")
          const from = requireRow(state.tickets, fromId, "Source ticket")
          const into = requireRow(state.tickets, intoId, "Destination ticket")
          if (from.mergedIntoId || into.mergedIntoId) throw new Error("Choose tickets that haven’t already been merged.")
          const at = nowIso()
          return { ...state, tickets: state.tickets.map((row) => {
            if (row.id === fromId) return { ...row, status: "closed", mergedIntoId: intoId, resolvedAt: at, updatedAt: at }
            if (row.id === intoId) return { ...row, updatedAt: at, messages: [...into.messages, ...from.messages].sort((a, b) => a.at.localeCompare(b.at)) }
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
          const row: MailThread = {
            id, subject: draft.subject, participants: [...new Set([...participants, ...(thread?.participants ?? [])])],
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
        apply({ type: "mail/move", collection: "mailThreads" }, (state) => ({
          ...state, mailThreads: state.mailThreads.map((row) => selected.has(row.id) ? { ...row, folder } : row),
        }), "mail:write")
        toaster.success(folder === "trash" ? "Moved to trash" : "Mail moved")
      },
      markMailRead(ids: string | string[], read = true) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/read", collection: "mailThreads" }, (state) => ({
          ...state, mailThreads: state.mailThreads.map((row) => selected.has(row.id) && row.unread === read ? { ...row, unread: !read } : row),
        }), "mail:read")
      },
      starMail(id: string, starred: boolean) {
        return mail.save("star", id, (row) => ({ ...row, starred }))
      },
      labelMail(ids: string | string[], labelIds: string[]) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/label", collection: "mailThreads" }, (state) => {
          for (const id of labelIds) requireRow(state.mailLabels, id, "Label")
          return { ...state, mailThreads: state.mailThreads.map((row) => selected.has(row.id) ? { ...row, labelIds: [...new Set(labelIds)] } : row) }
        }, "mail:write")
        toaster.success("Labels saved")
      },
      deleteMail(ids: string | string[]) {
        const selected = new Set(Array.isArray(ids) ? ids : [ids])
        apply({ type: "mail/delete", collection: "mailThreads" }, (state) => ({ ...state, mailThreads: state.mailThreads.filter((item) => !selected.has(item.id)) }), "mail:write")
        toaster.success("Mail deleted")
      },
      createChannel: channel.create, updateChannel: channel.update, deleteChannel: channel.remove,
      createDirectMessage: dm.create, updateDirectMessage: dm.update, deleteDirectMessage: dm.remove,
      startDirectMessage(otherId: string) {
        const state = get()
        const member = requireRow(state.team, otherId, "Member")
        const actor = activeMember(state)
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
          return withRow(state, key, { ...row, messages: row.messages.filter((item) => item.id !== messageId && item.replyToId !== messageId) })
        }, "chat:write")
      },
      reactToMessage(conversationId: string, messageId: string, emoji: string) {
        const key = get().channels.some((row) => row.id === conversationId) ? "channels" : "directMessages"
        const memberId = authorId()
        apply({ type: "chat/react", id: messageId, collection: key }, (state) => {
          const row = requireRow(state[key], conversationId, "Conversation")
          if (!row.memberIds.includes(memberId)) throw new Error("Join this conversation to react.")
          const message = requireRow(row.messages, messageId, "Message")
          const members = message.reactions.find((reaction) => reaction.emoji === emoji)?.memberIds ?? []
          const next = members.includes(memberId) ? members.filter((id) => id !== memberId) : [...members, memberId]
          const reactions = [...message.reactions.filter((reaction) => reaction.emoji !== emoji), ...(next.length ? [{ emoji, memberIds: next }] : [])]
          return withRow(state, key, { ...row, messages: row.messages.map((item) => item.id === messageId ? { ...item, reactions } : item) })
        }, "chat:write")
      },
      readConversation(id: string) {
        const key = get().channels.some((row) => row.id === id) ? "channels" : "directMessages"
        apply({ type: "chat/read", id, collection: key }, (state) => {
          const row = requireRow(state[key], id, "Conversation")
          return row.unread ? withRow(state, key, { ...row, unread: 0, lastReadAt: nowIso() }) : state
        }, "chat:read")
      },
      createCalendar: calendar.create, updateCalendar: calendar.update,
      deleteCalendar(id: string) {
        if (get().events.some((row) => row.calendarId === id)) throw new Error("Move this calendar’s events before deleting it.")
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
      createProject: project.create, updateProject: project.update,
      deleteProject(id: string) {
        apply({ type: "project/delete", id, collection: "projects" }, (state) => {
          requireRow(state.projects, id, "Project")
          const removeProject = <T extends { projectId?: string }>(rows: T[]) => rows.map((row) => row.projectId === id ? { ...row, projectId: undefined } : row)
          return {
            ...state, projects: state.projects.filter((row) => row.id !== id),
            boards: removeProject(state.boards), tasks: removeProject(state.tasks), files: removeProject(state.files),
            folders: removeProject(state.folders), notes: removeProject(state.notes),
          }
        }, "projects:write")
        toaster.success("Project deleted")
      },
      createBoard: board.create, updateBoard: board.update,
      deleteBoard(id: string) {
        if (get().tasks.some((row) => row.boardId === id)) throw new Error("Move this board’s tasks before deleting it.")
        board.remove(id)
      },
      createTask: task.create, updateTask: task.update, deleteTask: task.remove,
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
        return task.save("complete", id, (row) => ({ ...row, status: done ? "done" : "todo", completedAt: done ? row.completedAt ?? nowIso() : undefined }), done ? "Task completed" : "Task reopened")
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
        if (get().folders.some((row) => row.parentId === id) || get().files.some((row) => row.folderId === id)) throw new Error("Empty this folder before deleting it.")
        folder.remove(id)
      },
      moveFolder(id: string, parentId?: string) {
        return folder.save("move", id, (row, state) => {
          let ancestor = parentId
          const visited = new Set([id])
          while (ancestor) {
            if (visited.has(ancestor)) throw new Error("A folder can’t be moved into itself or one of its children.")
            visited.add(ancestor)
            ancestor = requireRow(state.folders, ancestor, "Folder").parentId
          }
          return { ...row, parentId }
        }, "Folder moved")
      },
      uploadFile(draft: Pick<WorkspaceFile, "name" | "type" | "size" | "folderId" | "projectId" | "url">) {
        const at = nowIso()
        return file.create({ ...draft, type: draft.type || "application/octet-stream", createdAt: at, updatedAt: at, ownerId: authorId(), sharedWith: [] }, "upload")
      },
      updateFile: file.update, deleteFile: file.remove,
      renameFile(id: string, name: string) {
        return file.save("rename", id, (row) => ({ ...row, name, updatedAt: nowIso() }), "File renamed")
      },
      moveFile(id: string, folderId?: string) {
        return file.save("move", id, (row, state) => {
          const folder = folderId ? requireRow(state.folders, folderId, "Folder") : undefined
          return { ...row, folderId, projectId: folder?.projectId ?? row.projectId, updatedAt: nowIso() }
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
        if (get().candidates.some((row) => row.jobId === id)) throw new Error("Close the job to retain its candidates’ records.")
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
          return withRow(state, "articles", { ...row, helpful: row.helpful + Number(helpful), unhelpful: row.unhelpful + Number(!helpful) })
        })
        toaster.success("Thanks for your feedback")
      },
      createHelpCategory: category.create, updateHelpCategory: category.update,
      deleteHelpCategory(id: string) {
        if (get().articles.some((row) => row.categoryId === id) || get().faqs.some((row) => row.categoryId === id)) throw new Error("Move the articles and questions in this category first.")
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
            if (emails.has(member.email)) throw new Error(`${member.email} appears more than once in this import.`)
            emails.add(member.email)
            return member
          })
          return { ...state, team: [...state.team, ...members] }
        }, "team:write")
        toaster.success(`${members.length} ${members.length === 1 ? "member" : "members"} invited`)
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
          return { ...state, team: state.team.filter((row) => row.id !== id), accounts, passwords }
        }, "team:write")
        toaster.success("Member removed")
      },
      createRole(draft: Omit<Draft<seed.Role>, "builtIn">) {
        if (draft.permissions.some((permission) => !can(get(), permission))) throw new Error("You can only grant access you have.")
        return role.create({ ...draft, builtIn: false })
      },
      updateRole(id: RoleId, patch: Patch<Omit<seed.Role, "builtIn">>) {
        return role.save("update", id, (row, state) => {
          if (row.id === "owner" || row.id === "admin") throw new Error("This role is required to manage access.")
          if (patch.permissions?.some((permission) => !can(state, permission))) throw new Error("You can only grant access you have.")
          return { ...row, ...patch, builtIn: row.builtIn }
        }, "Role saved")
      },
      duplicateRole(id: RoleId, name?: string) {
        const source = requireRow(get().roles, id, "Role")
        if (source.permissions.some((permission) => !can(get(), permission))) throw new Error("You can only grant access you have.")
        return role.create({ ...source, id: undefined, name: name ?? `${source.name} copy`, builtIn: false }, "duplicate")
      },
      deleteRole(id: RoleId) {
        const state = get()
        const row = requireRow(state.roles, id, "Role")
        if (row.builtIn || state.team.some((member) => member.role === id)) throw new Error("Choose a custom role with no members assigned.")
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
        if (id === get().workspace) throw new Error("Switch workspaces before deleting this one.")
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
          if (plan.storageGb * 1e9 < storageBytes(state)) throw teamFail(state, "Choose a plan with enough storage for your files.")
          const workspaces = state.workspaces.map((row) => row.id === state.workspace ? { ...row, plan: plan.name } : row)
          return { ...state, workspacePlanId: plan.id, workspaces }
        }, "billing:write")
        toaster.success("Workspace plan changed")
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
        if (!name || !draft.scopes.length || draft.scopes.some((scope) => !seed.API_SCOPES.includes(scope))) throw new Error("Enter a name and select at least one valid scope.")
        const token = `lk_demo_${crypto.randomUUID().replaceAll("-", "")}`
        const row: seed.ApiKey = { id: newId("key"), name, token, prefix: token.slice(0, 12), scopes: [...new Set(draft.scopes)], createdAt: nowIso() }
        apply({ type: "api-key/create", id: row.id, collection: "apiKeys" }, (state) => ({ ...state, apiKeys: [row, ...state.apiKeys] }), "settings:write")
        toaster.success("API key created")
        return row
      },
      revokeApiKey(id: string) {
        apply({ type: "api-key/revoke", id, collection: "apiKeys" }, (state) => {
          const row = requireRow(state.apiKeys, id, "API key")
          return withRow(state, "apiKeys", { ...row, token: "", revokedAt: row.revokedAt ?? nowIso() })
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
        toaster.success(`Welcome back, ${me(get())?.name.split(" ")[0]}`)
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
  }, [apply, get])
}

export type Actions = ReturnType<typeof useActions>
type Store = {
  state: State
  actions: Actions
  checkpoint(): StoreCheckpoint
  restore(checkpoint: StoreCheckpoint): void
  editedSince(checkpoint: StoreCheckpoint): boolean
  subscribeAskWrites(listener: (write: StoreWrite) => void): () => void
}

const StoreContext = React.createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState(initialState)
  const latest = React.useRef({ state, edits: 0 })
  const [listeners] = React.useState(() => new Set<(write: StoreWrite) => void>())
  const get = React.useCallback(() => latest.current.state, [])
  const apply = React.useCallback<Apply>((action, update, permission) => {
    const before = latest.current
    if (permission && !can(before.state, permission)) throw new Error("Your role does not have permission to make this change.")
    const origin = checkStoreWrite(currentAgentSource(), action.type)
    const next = update(before.state)
    if (next === before.state) return
    latest.current = { state: next, edits: before.edits + (origin.ask ? 0 : 1) }
    setState(next)
    if (origin.ask && action.type !== "period/set") {
      for (const listener of listeners) listener({ action, state: next, confirmation: origin.confirmation })
    }
  }, [listeners])
  const actions = useActions(apply, get)
  const checkpoint = React.useCallback(() => latest.current, [])
  const editedSince = React.useCallback((checkpoint: StoreCheckpoint) => checkpoint.edits !== latest.current.edits, [])
  const restore = React.useCallback((checkpoint: StoreCheckpoint) => {
    if (editedSince(checkpoint)) throw new Error("The workspace changed after this task.")
    apply({ type: "store/restore" }, (state) => ({
      ...checkpoint.state, appearance: state.appearance, session: state.session, lastMemberId: state.lastMemberId,
      workspace: state.workspace, viewAs: state.viewAs,
    }))
  }, [apply, editedSince])
  const subscribeAskWrites = React.useCallback((listener: (write: StoreWrite) => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, [listeners])
  const value = React.useMemo(() => ({ state, actions, checkpoint, restore, editedSince, subscribeAskWrites }), [state, actions, checkpoint, restore, editedSince, subscribeAskWrites])
  return <StoreContext value={value}>{children}</StoreContext>
}

export function useStore() {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error("useStore must be used inside <Frontdesk>.")
  return store
}
