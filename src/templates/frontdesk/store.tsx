"use client"

/* Larkspur's state lasts for the preview session. Writes run through a named action, a permission
   check and one synchronous transition. A real backend can replace an action's implementation
   without changing the page that calls it. */

import * as React from "react"

import { createToaster } from "@/components/ui/toast"

import { checkStoreWrite, currentAgentSource } from "./agent"
import * as seed from "./data"
import type {
  Account, AccountSession, ApiScope, Attachment, ChatMessage, Comment, Company, Contact,
  Deal, Domain, FeedEntry, Invoice, Iso, Language, MailFolderId, MailMessage, MailThread, Member,
  NotificationChannel, NotificationEvent, PaymentMethod, Permission, RoleId, Subscription, TaskStatus,
  Ticket, WorkspaceFile, WorkspaceSettings,
} from "./data"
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

/** An error in the workspace language. */
const fail = (state: State, key: StoreMessage, vars?: Record<string, string | number>) => new Error(storeText(state.appearance.language, key, vars))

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

/** Exported for the store tests; pages use `useStore().actions`. */
export function useActions(apply: Apply, get: () => State) {
  return React.useMemo(() => {
    function crud<K extends Collection>(key: K, domain: Domain, singular: string, prefix: string, quiet = false) {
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
    const feed = crud("feed", "team", "Feed entry", "feed")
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
        const contacts = rows.map((row): Contact => ({ ...row, id: newId("contact"), createdAt: nowIso() }))
        apply({ type: "contact/import", collection: "contacts" }, (state) => {
          const emails = new Set(state.contacts.map((row) => emailAddress(row.email)))
          for (const row of contacts) {
            const email = emailAddress(row.email)
            if (emails.has(email)) throw new Error(`A contact with ${email} already exists.`)
            emails.add(email)
          }
          return { ...state, contacts: [...contacts, ...state.contacts] }
        }, "crm:write")
        toaster.success(`${contacts.length} contacts imported`)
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
        }, storeText(get().appearance.language, "Invoice saved"))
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
        if (state.workspacePlanId === id || state.subscriptions.some((row) => row.planId === id)) throw new Error("This plan is still in use.")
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
        }, storeText(get().appearance.language, "Subscription saved"))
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
        }, storeText(get().appearance.language, "Ticket saved"))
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
      createJob: job.create, updateJob: job.update,
      deleteJob(id: string) {
        if (get().candidates.some((row) => row.jobId === id)) throw new Error("Close the job to retain its candidates’ records.")
        job.remove(id)
      },
      createCandidate: candidate.create, updateCandidate: candidate.update, deleteCandidate: candidate.remove,
      moveCandidate(id: string, stage: seed.CandidateStage) {
        return candidate.save("move", id, (row) => ({ ...row, stage, updatedAt: nowIso() }), "Candidate moved")
      },
      createPost: post.create, updatePost: post.update, deletePost: post.remove,
      publishPost(id: string, scheduledAt?: Iso) {
        return post.save("publish", id, (row) => ({
          ...row, publishedAt: scheduledAt ? undefined : nowIso(), scheduledAt, status: scheduledAt ? "scheduled" : "published", updatedAt: nowIso(),
        }), scheduledAt ? "Post scheduled" : "Post published")
      },
      unpublishPost(id: string) {
        return post.save("unpublish", id, (row) => ({ ...row, status: "draft", publishedAt: undefined, scheduledAt: undefined, updatedAt: nowIso() }), "Post unpublished")
      },
      createFeedEntry(draft: Pick<FeedEntry, "title" | "body" | "kind" | "to">) {
        return feed.create({ ...draft, at: nowIso(), authorId: authorId(), comments: [], reactions: [] })
      },
      updateFeedEntry: feed.update, deleteFeedEntry: feed.remove,
      commentOnFeed(id: string, body: string) {
        const comment = appendComment(body)
        return feed.save("comment", id, (row) => ({ ...row, comments: [...row.comments, comment] }), "Comment added")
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
          const missing = takeover.filter(([, domain, needed]) => needed && !can(state, `${domain}:write`)).map(([area]) => storeText(state.appearance.language, area))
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
        toaster.success(storeText(get().appearance.language, "Member removed. Their records moved to you."))
      },
      createRole(draft: Omit<Draft<seed.Role>, "builtIn">) {
        const state = get()
        const permissions = Array.isArray(draft.permissions) ? draft.permissions : []
        if (permissions.some((permission) => !can(state, permission))) throw new Error("You can only grant access you have.")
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
        if (source.permissions.some((permission) => !can(state, permission))) throw new Error("You can only grant access you have.")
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
        if (row.builtIn || state.team.some((member) => member.role === id)) throw new Error("Choose a custom role with no members assigned.")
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
          const settings = { ...state.settings, ...patch }
          return { ...state, settings, workspaces: state.workspaces.map((row) => row.id === state.workspace ? { ...row, name: settings.name } : row) }
        }, "settings:write")
        toaster.success("Workspace settings saved")
      },
      changePlan(planId: string) {
        apply({ type: "plan/change", id: planId, collection: "plans" }, (state) => {
          const plan = requireRow(state.plans, planId, "Plan")
          if (plan.seats < state.team.length) throw new Error("Choose a plan with enough seats for the team.")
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
