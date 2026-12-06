/* Every page beyond the foundation, in React's order. Phase (a) of the port: each address answers with its
   real title, permission and breadcrumb, and a placeholder body that later phases replace with the page. */
import { placeholder, records } from "./placeholder"
import type { RouteDef } from "./router.svelte"

const hiringPath = "/team/hiring"
const jobPath = (id: string) => `${hiringPath}/${encodeURIComponent(id)}`
const blogPath = "/team/blog"
const postPath = (id: string) => `${blogPath}/${encodeURIComponent(id)}`
const calendarCrumb = { label: "Calendar", to: "/calendar" }
const rolesTitle = "Roles & permissions"

export const mailRoutes: RouteDef[] = [
  placeholder("/mail", "Mail", { permission: "mail:read" }),
  placeholder("/mail/:id", "Mail thread", { permission: "mail:read", crumbs: () => [{ label: "Mail", to: "/mail" }, { label: "Mail thread" }] }),
]
export const chatRoutes: RouteDef[] = [
  placeholder("/chat", "Chat", { permission: "chat:read" }),
  placeholder("/chat/channels/:id", "Channel", { permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Channel" }] }),
  placeholder("/chat/dm/:id", "Direct message", { permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Direct message" }] }),
]
export const calendarRoutes: RouteDef[] = [
  placeholder("/calendar", "Calendar", { permission: "calendar:read" }),
  placeholder("/calendar/calendars/:id", "Calendar", { permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Calendar" }] }),
  placeholder("/calendar/:id", "Event", { permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Event" }] }),
]
export const tasksRoutes: RouteDef[] = [
  placeholder("/tasks", "Tasks", { permission: "tasks:read" }),
  placeholder("/tasks/todo", "Todo", { permission: "tasks:read" }),
  placeholder("/tasks/boards/:id", "Board", { permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Board" }] }),
  placeholder("/tasks/:id", "Task", { permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Task" }] }),
]
export const projectsRoutes: RouteDef[] = records("/projects", "Projects", "Project", "projects:read")
export const filesRoutes: RouteDef[] = [
  placeholder("/files", "Files", { permission: "files:read" }),
  placeholder("/files/folders/:id", "Folder", { permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "Folder" }] }),
  placeholder("/files/:id", "File", { permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "File" }] }),
]
export const notesRoutes: RouteDef[] = records("/notes", "Notes", "Document", "notes:read")
export const crmContactsRoutes: RouteDef[] = records("/crm/contacts", "Contacts", "Contact", "crm:read")
export const crmCompaniesRoutes: RouteDef[] = records("/crm/companies", "Companies", "Company", "crm:read")
export const crmDealsRoutes: RouteDef[] = records("/crm/deals", "Deals", "Deal", "crm:read")
export const crmLeadsRoutes: RouteDef[] = records("/crm/leads", "Leads", "Lead", "crm:read")
export const crmActivitiesRoutes: RouteDef[] = records("/crm/activities", "Activities", "Activity", "crm:read")

const invoicesPath = "/billing/invoices"
export const invoicesRoutes: RouteDef[] = [
  placeholder(`${invoicesPath}/new`, "Create invoice", { permission: "billing:write", crumbs: () => [{ label: "Invoices", to: invoicesPath }, { label: "Create invoice" }] }),
  placeholder(`${invoicesPath}/:id/edit`, "Edit invoice", { permission: "billing:write", crumbs: ({ params }) => [{ label: "Invoices", to: invoicesPath }, { label: "Invoice", to: `${invoicesPath}/${params.id}` }, { label: "Edit invoice" }] }),
  placeholder(`${invoicesPath}/:id/preview`, "Invoice preview", { permission: "billing:read", layout: "bare", auth: true }),
  placeholder(invoicesPath, "Invoices", { permission: "billing:read" }),
  placeholder(`${invoicesPath}/:id`, "Invoice", { permission: "billing:read", crumbs: () => [{ label: "Invoices", to: invoicesPath }, { label: "Invoice" }] }),
]
export const subscriptionsRoutes: RouteDef[] = records("/billing/subscriptions", "Subscriptions", "Subscription", "billing:read")
export const ticketsRoutes: RouteDef[] = records("/support/tickets", "Tickets", "Ticket", "support:read")
export const helpCenterRoutes: RouteDef[] = [
  placeholder("/help-center", "Help center"),
  placeholder("/help-center/:id", "Article", { crumbs: () => [{ label: "Help center", to: "/help-center" }, { label: "Article" }] }),
]

const usersPath = "/team/users"
export const usersRoutes: RouteDef[] = [
  placeholder(`${usersPath}/new`, "Create user", { permission: "team:write", crumbs: () => [{ label: "Users", to: usersPath }, { label: "Create user" }] }),
  placeholder(`${usersPath}/:id/edit`, "Edit user", { permission: "team:write", crumbs: ({ params }) => [{ label: "Users", to: usersPath }, { label: "User", to: `${usersPath}/${params.id}` }, { label: "Edit user" }] }),
  placeholder(usersPath, "Users", { permission: "team:read" }),
  placeholder(`${usersPath}/:id`, "User", { permission: "team:read", crumbs: () => [{ label: "Users", to: usersPath }, { label: "User" }] }),
]
export const rolesRoutes: RouteDef[] = records("/team/roles", rolesTitle, "Role", "team:read")
export const hiringRoutes: RouteDef[] = [
  placeholder(hiringPath, "Hiring", { permission: "hiring:read" }),
  placeholder(`${hiringPath}/new`, "Create job", { permission: "hiring:write", crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Create job" }] }),
  placeholder(`${hiringPath}/candidates/:id`, "Candidate", { permission: "hiring:read", crumbs: () => [{ label: "Hiring", to: `${hiringPath}?view=pipeline` }, { label: "Candidate" }] }),
  placeholder(`${hiringPath}/:id/edit`, "Edit job", { permission: "hiring:write", crumbs: ({ params }) => [{ label: "Hiring", to: hiringPath }, { label: "Job", to: jobPath(params.id) }, { label: "Edit job" }] }),
  placeholder(`${hiringPath}/:id`, "Job", { permission: "hiring:read", crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Job" }] }),
]
export const blogRoutes: RouteDef[] = [
  placeholder(blogPath, "Blog", { permission: "blog:read" }),
  placeholder(`${blogPath}/new`, "Create post", { permission: "blog:write", crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Create post" }] }),
  placeholder(`${blogPath}/:id/edit`, "Edit post", { permission: "blog:write", crumbs: ({ params }) => [{ label: "Blog", to: blogPath }, { label: "Post", to: postPath(params.id) }, { label: "Edit post" }] }),
  placeholder(`${blogPath}/:id`, "Post", { permission: "blog:read", crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Post" }] }),
]
export const feedRoutes: RouteDef[] = records("/team/feed", "Feed", "Feed entry", "team:read")
export const pricingRoutes: RouteDef[] = [
  placeholder("/pricing", "Pricing"),
  placeholder("/checkout", "Checkout", { permission: "billing:write" }),
]
export const faqRoutes: RouteDef[] = [placeholder("/faq", "FAQ")]
export const wizardsRoutes: RouteDef[] = [
  placeholder("/wizards/deal", "Create deal", { permission: "crm:write", crumbs: () => [{ label: "Deals", to: "/crm/deals" }, { label: "Create deal" }] }),
  placeholder("/wizards/onboarding", "Onboarding", { permission: "settings:write" }),
]
export const profilesRoutes: RouteDef[] = [
  placeholder("/profiles/user", "User profile", { permission: "team:read" }),
  placeholder("/profiles/user/:id", "User profile", { permission: "team:read", crumbs: () => [{ label: "Team profile", to: "/profiles/team" }, { label: "User profile" }] }),
  placeholder("/profiles/company", "Company profile", { permission: "team:read" }),
  placeholder("/profiles/company/:id", "Company profile", { permission: "crm:read", crumbs: () => [{ label: "Companies", to: "/crm/companies" }, { label: "Company profile" }] }),
  placeholder("/profiles/team", "Team profile", { permission: "team:read" }),
]
export const frontPagesRoutes: RouteDef[] = [
  placeholder("/front", "Larkspur", { layout: "bare" }),
  placeholder("/front/pricing", "Pricing", { layout: "bare" }),
  placeholder("/front/help-center", "Help center", { layout: "bare" }),
  placeholder("/front/help-center/:id", "Article", { layout: "bare" }),
  placeholder("/front/checkout", "Checkout", { layout: "bare" }),
]
export const dashboardProjectsRoutes: RouteDef[] = [placeholder("/dashboards/projects", "Projects dashboard", { permission: "projects:read" })]
export const dashboardSupportRoutes: RouteDef[] = [placeholder("/dashboards/support", "Support dashboard", { permission: "support:read" })]
export const dashboardFilesRoutes: RouteDef[] = [placeholder("/dashboards/files", "Files dashboard", { permission: "files:read" })]

export const appRoutes = [
  ...mailRoutes,
  ...chatRoutes,
  ...calendarRoutes,
  ...tasksRoutes,
  ...projectsRoutes,
  ...filesRoutes,
  ...notesRoutes,
  ...crmContactsRoutes,
  ...crmCompaniesRoutes,
  ...crmDealsRoutes,
  ...crmLeadsRoutes,
  ...crmActivitiesRoutes,
  ...invoicesRoutes,
  ...subscriptionsRoutes,
  ...ticketsRoutes,
  ...helpCenterRoutes,
  ...usersRoutes,
  ...rolesRoutes,
  ...hiringRoutes,
  ...blogRoutes,
  ...feedRoutes,
  ...pricingRoutes,
  ...faqRoutes,
  ...wizardsRoutes,
  ...profilesRoutes,
  ...frontPagesRoutes,
  ...dashboardProjectsRoutes,
  ...dashboardSupportRoutes,
  ...dashboardFilesRoutes,
]
