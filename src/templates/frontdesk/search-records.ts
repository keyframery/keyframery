import { translate, type Message } from "./i18n"
import { visibleAddresses } from "./mail-data"
import { me, type State } from "./store"
import { viewerConversations, viewerMail } from "./viewer-records"

export type SearchRecord = {
  group: Message
  to: string
  id: string
  label: string
  keywords?: string[]
}

function records<T extends { id: string }>(group: Message, path: string, rows: T[], label: (row: T) => string, keywords?: (row: T) => string[], target?: (row: T) => string): SearchRecord[] {
  return rows.map((row) => ({
    group, to: target?.(row) ?? `${path}/${encodeURIComponent(row.id)}`, id: row.id,
    label: label(row), keywords: keywords?.(row),
  }))
}

/** Details with their own addresses get their own result. Nested records open the containing page. */
export function searchRecords(state: State) {
  const company = (id?: string) => state.companies.find((entry) => entry.id === id)?.name ?? id ?? ""
  const planName = (name: string) => translate(state.appearance.language, name)
  const plan = (id: string) => planName(state.plans.find((entry) => entry.id === id)?.name ?? id)
  const email = me(state)?.email
  const mailbox = viewerMail(state)
  const channels = viewerConversations(state, state.channels)
  const directMessages = viewerConversations(state, state.directMessages)
  const chatKeywords = (row: (typeof channels)[number] | (typeof directMessages)[number]) => row.messages.flatMap((message) => [message.body, ...message.attachments.map((file) => file.name)])
  const labels = new Set(mailbox.flatMap((thread) => thread.labelIds))
  const conversations = new Set([
    ...mailbox.map(({ id }) => `/mail/${encodeURIComponent(id)}`),
    ...channels.map(({ id }) => `/chat/channels/${encodeURIComponent(id)}`),
    ...directMessages.map(({ id }) => `/chat/dm/${encodeURIComponent(id)}`),
  ])
  const notices = state.notifications.filter(({ kind, to }) => {
    const target = to?.split("?")[0]
    if (kind === "mail" || target?.startsWith("/mail/") || target?.startsWith("/chat/")) {
      return target !== undefined && conversations.has(target)
    }
    return true
  })
  return [
    ...records("Contacts", "/crm/contacts", state.contacts, (row) => row.name, (row) => [row.email, row.title, company(row.companyId)]),
    ...records("Companies", "/crm/companies", state.companies, (row) => row.name, (row) => [row.domain, row.industry]),
    ...records("Deals", "/crm/deals", state.deals, (row) => row.name, (row) => [company(row.companyId), row.notes]),
    ...records("Leads", "/crm/leads", state.leads, (row) => row.name, (row) => [row.email, row.company]),
    ...records("Activities", "/crm/activities", state.activities, (row) => row.title, (row) => [row.type, row.body]),
    ...records("Invoices", "/billing/invoices", state.invoices, (row) => `${row.number} · ${company(row.companyId)}`, (row) => [row.status, ...row.lineItems.map((line) => line.name)]),
    ...records("Subscriptions", "/billing/subscriptions", state.subscriptions, (row) => `${company(row.companyId)} · ${plan(row.planId)}`, (row) => [row.status, row.interval]),
    ...records("Tickets", "/support/tickets", state.tickets, (row) => `#${row.number} · ${row.subject}`, (row) => [row.status, ...row.messages.map((message) => message.body)]),
    ...records("Mail", "/mail", mailbox, (row) => row.subject, (row) => row.messages.flatMap((message) => [...visibleAddresses(message, email), message.body, ...message.attachments.map((file) => file.name)])),
    ...records("Mail", "/mail", state.mailFolders, (row) => row.name, undefined, (row) => `/mail?folder=${encodeURIComponent(row.id)}`),
    ...records("Mail", "/mail", state.mailLabels.filter(({ id }) => labels.has(id)), (row) => row.name, undefined, (row) => `/mail?label=${encodeURIComponent(row.id)}`),
    ...records("Chat", "/chat/channels", channels, (row) => `#${row.name}`, (row) => [row.description, ...chatKeywords(row)]),
    ...records("Chat", "/chat/dm", directMessages, (row) => row.name, chatKeywords),
    ...records("Calendar", "/calendar", state.events, (row) => row.title),
    ...records("Calendar", "/calendar/calendars", state.calendars, (row) => row.name),
    ...records("Projects", "/projects", state.projects, (row) => row.name),
    ...records("Tasks", "/tasks/boards", state.boards, (row) => row.title),
    ...records("Tasks", "/tasks", state.tasks, (row) => row.title, (row) => [...row.checklist.map((item) => item.title), ...row.comments.map((c) => c.body)]),
    ...records("Files", "/files", state.files, (row) => row.name, (row) => [row.type]),
    ...records("Files", "/files/folders", state.folders, (row) => row.name),
    ...records("Notes", "/notes", state.notes, (row) => row.title, (row) => [row.body, ...row.tags]),
    ...records("Users", "/team/users", state.team, (row) => row.name, (row) => [row.email, row.title]),
    ...records("Roles", "/team/roles", state.roles, (row) => row.name, (row) => [row.description]),
    ...records("Hiring", "/team/hiring", state.jobs, (row) => row.title),
    ...records("Hiring", "/team/hiring/candidates", state.candidates, (row) => row.name),
    ...records("Blog", "/team/blog", state.posts, (row) => row.title),
    ...records("Feed", "/team/feed", state.feed, (row) => row.title, (row) => [row.body, ...row.comments.map((c) => c.body)]),
    ...records("Help center", "/help-center", state.articles.filter((row) => row.published), (row) => row.title, (row) => [row.summary]),
    ...records("Help center", "/help-center", state.helpCategories, (row) => row.name, (row) => [row.description], (row) => `/help-center?topic=${encodeURIComponent(row.id)}`),
    ...records("FAQ", "/faq", state.faqs, (row) => row.question, (row) => [row.answer], (row) => `/faq?question=${encodeURIComponent(row.id)}`),
    ...records("Notifications", "/notifications", notices, (row) => row.title, (row) => [row.body], (row) => row.to ?? "/notifications"),
    ...records("Pricing", "/pricing", state.plans, (row) => planName(row.name), (row) => [row.name, ...row.features], () => "/pricing"),
    ...records("Billing & plans", "/settings/billing", state.billingHistory, (row) => row.id,
      (row) => [plan(row.planId), row.status], () => "/settings/billing"),
  ]
}
