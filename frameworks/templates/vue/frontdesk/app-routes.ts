/* Every app and business page, in React's order (app-routes.ts). Phase (a) of the Vue port registers each with the
   in-preparation page so the navigation, ⌘K, permissions and page titles are complete; phases (b) and (c) swap each
   group for its module's own routes (mail.ts, chat.ts, ...), as React imports them. */
import { placeholder, records } from "./placeholder"
import type { RouteDef } from "./router"

const mailRoutes: RouteDef[] = records("/mail", "Mail", "Mail thread", "mail:read")
const chatRoutes: RouteDef[] = [
  placeholder("/chat", "Chat", { permission: "chat:read" }),
  placeholder("/chat/channels/:id", "Channel", { permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Channel" }] }),
  placeholder("/chat/dm/:id", "Direct message", { permission: "chat:read", crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Direct message" }] }),
]
const calendarCrumb = { label: "Calendar", to: "/calendar" }
const calendarRoutes: RouteDef[] = [
  placeholder("/calendar", "Calendar", { permission: "calendar:read" }),
  placeholder("/calendar/calendars/:id", "Calendar", { permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Calendar" }] }),
  placeholder("/calendar/:id", "Event", { permission: "calendar:read", crumbs: () => [calendarCrumb, { label: "Event" }] }),
]
const tasksRoutes: RouteDef[] = [
  placeholder("/tasks", "Tasks", { permission: "tasks:read" }),
  placeholder("/tasks/todo", "Todo", { permission: "tasks:read" }),
  placeholder("/tasks/boards/:id", "Board", { permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Board" }] }),
  placeholder("/tasks/:id", "Task", { permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Task" }] }),
]
const projectsRoutes = records("/projects", "Projects", "Project", "projects:read")
const filesRoutes: RouteDef[] = [
  placeholder("/files", "Files", { permission: "files:read" }),
  placeholder("/files/folders/:id", "Folder", { permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "Folder" }] }),
  placeholder("/files/:id", "File", { permission: "files:read", crumbs: () => [{ label: "Files", to: "/files" }, { label: "File" }] }),
]
const notesRoutes = records("/notes", "Notes", "Document", "notes:read")
const crmContactsRoutes = records("/crm/contacts", "Contacts", "Contact", "crm:read")
const crmCompaniesRoutes = records("/crm/companies", "Companies", "Company", "crm:read")
const crmDealsRoutes = records("/crm/deals", "Deals", "Deal", "crm:read")
const crmLeadsRoutes = records("/crm/leads", "Leads", "Lead", "crm:read")
const crmActivitiesRoutes = records("/crm/activities", "Activities", "Activity", "crm:read")
const invoicesPath = "/billing/invoices"
const invoicesRoutes: RouteDef[] = [
  placeholder(`${invoicesPath}/new`, "Create invoice", { permission: "billing:write", crumbs: () => [{ label: "Invoices", to: invoicesPath }, { label: "Create invoice" }] }),
  placeholder(`${invoicesPath}/:id/edit`, "Edit invoice", { permission: "billing:write", crumbs: ({ params }) => [{ label: "Invoices", to: invoicesPath }, { label: "Invoice", to: `${invoicesPath}/${params.id}` }, { label: "Edit invoice" }] }),
  placeholder(`${invoicesPath}/:id/preview`, "Invoice preview", { permission: "billing:read", layout: "bare", auth: true }),
  ...records(invoicesPath, "Invoices", "Invoice", "billing:read"),
]
const subscriptionsRoutes = records("/billing/subscriptions", "Subscriptions", "Subscription", "billing:read")
const ticketsRoutes = records("/support/tickets", "Tickets", "Ticket", "support:read")
const helpCenterRoutes: RouteDef[] = [
  placeholder("/help-center", "Help center"),
  placeholder("/help-center/:id", "Article", { crumbs: () => [{ label: "Help center", to: "/help-center" }, { label: "Article" }] }),
]
const usersPath = "/team/users"
const usersRoutes: RouteDef[] = [
  placeholder(`${usersPath}/new`, "Create user", { permission: "team:write", crumbs: () => [{ label: "Users", to: usersPath }, { label: "Create user" }] }),
  placeholder(`${usersPath}/:id/edit`, "Edit user", { permission: "team:write", crumbs: ({ params }) => [{ label: "Users", to: usersPath }, { label: "User", to: `${usersPath}/${params.id}` }, { label: "Edit user" }] }),
  ...records(usersPath, "Users", "User", "team:read"),
]
const rolesRoutes = records("/team/roles", "Roles & permissions", "Role", "team:read")
const hiringPath = "/team/hiring"
const hiringRoutes: RouteDef[] = [
  placeholder(hiringPath, "Hiring", { permission: "hiring:read" }),
  placeholder(`${hiringPath}/new`, "Create job", { permission: "hiring:write", crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Create job" }] }),
  placeholder(`${hiringPath}/candidates/:id`, "Candidate", { permission: "hiring:read", crumbs: () => [{ label: "Hiring", to: `${hiringPath}?view=pipeline` }, { label: "Candidate" }] }),
  placeholder(`${hiringPath}/:id/edit`, "Edit job", { permission: "hiring:write", crumbs: ({ params }) => [{ label: "Hiring", to: hiringPath }, { label: "Job", to: `${hiringPath}/${params.id}` }, { label: "Edit job" }] }),
  placeholder(`${hiringPath}/:id`, "Job", { permission: "hiring:read", crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Job" }] }),
]
const blogPath = "/team/blog"
const blogRoutes: RouteDef[] = [
  placeholder(blogPath, "Blog", { permission: "blog:read" }),
  placeholder(`${blogPath}/new`, "Create post", { permission: "blog:write", crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Create post" }] }),
  placeholder(`${blogPath}/:id/edit`, "Edit post", { permission: "blog:write", crumbs: ({ params }) => [{ label: "Blog", to: blogPath }, { label: "Post", to: `${blogPath}/${params.id}` }, { label: "Edit post" }] }),
  placeholder(`${blogPath}/:id`, "Post", { permission: "blog:read", crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Post" }] }),
]
const feedRoutes = records("/team/feed", "Feed", "Feed entry", "team:read")
const pricingRoutes: RouteDef[] = [
  placeholder("/pricing", "Pricing"),
  placeholder("/checkout", "Checkout", { permission: "billing:write" }),
]
const faqRoutes: RouteDef[] = [placeholder("/faq", "FAQ")]
const wizardsRoutes: RouteDef[] = [
  placeholder("/wizards/deal", "Create deal", { permission: "crm:write", crumbs: () => [{ label: "Deals", to: "/crm/deals" }, { label: "Create deal" }] }),
  placeholder("/wizards/onboarding", "Onboarding", { permission: "settings:write" }),
]
const profilesRoutes: RouteDef[] = [
  placeholder("/profiles/user", "User profile", { permission: "team:read" }),
  placeholder("/profiles/user/:id", "User profile", { permission: "team:read", crumbs: () => [{ label: "Team profile", to: "/profiles/team" }, { label: "User profile" }] }),
  placeholder("/profiles/company", "Company profile", { permission: "team:read" }),
  placeholder("/profiles/company/:id", "Company profile", { permission: "crm:read", crumbs: () => [{ label: "Companies", to: "/crm/companies" }, { label: "Company profile" }] }),
  placeholder("/profiles/team", "Team profile", { permission: "team:read" }),
]
const frontPagesRoutes: RouteDef[] = [
  placeholder("/front", "Larkspur", { layout: "bare" }),
  placeholder("/front/pricing", "Pricing", { layout: "bare" }),
  placeholder("/front/help-center", "Help center", { layout: "bare" }),
  placeholder("/front/help-center/:id", "Article", { layout: "bare" }),
  placeholder("/front/checkout", "Checkout", { layout: "bare" }),
]
const dashboardProjectsRoutes = [placeholder("/dashboards/projects", "Projects dashboard", { permission: "projects:read" })]
const dashboardSupportRoutes = [placeholder("/dashboards/support", "Support dashboard", { permission: "support:read" })]
const dashboardFilesRoutes = [placeholder("/dashboards/files", "Files dashboard", { permission: "files:read" })]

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
