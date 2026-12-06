/* App and standalone dashboard routes. */
import { blogRoutes } from "./blog-routes"
import { calendarRoutes } from "./calendar-routes"
import { chatRoutes } from "./chat-routes"
import { crmActivitiesRoutes } from "./crm-activities-routes"
import { crmCompaniesRoutes } from "./crm-companies-routes"
import { crmContactsRoutes } from "./crm-contacts-routes"
import { crmDealsRoutes } from "./crm-deals-routes"
import { crmLeadsRoutes } from "./crm-leads-routes"
import FilesDashboard from "./dashboard-files.svelte"
import ProjectsDashboard from "./dashboard-projects.svelte"
import SupportDashboard from "./dashboard-support.svelte"
import { dealWizardRoutes } from "./deal-wizard-routes"
import { faqRoutes } from "./faq-routes"
import { feedRoutes } from "./feed-routes"
import { filesRoutes } from "./files-routes"
import { frontPagesRoutes } from "./front-pages-routes"
import { helpCenterRoutes } from "./help-center-routes"
import { hiringRoutes } from "./hiring-routes"
import { invoicesRoutes } from "./invoices-routes"
import { mailRoutes } from "./mail-routes"
import { notesRoutes } from "./notes-routes"
import { onboardingRoutes } from "./onboarding-routes"
import { pricingRoutes } from "./pricing-routes"
import { profilesRoutes } from "./profiles-routes"
import { projectsRoutes } from "./projects-routes"
import { rolesRoutes } from "./roles-routes"
import { page, type RouteDef } from "./router.svelte"
import { subscriptionsRoutes } from "./subscriptions-routes"
import { tasksRoutes } from "./tasks-routes"
import { ticketsRoutes } from "./tickets-routes"
import { usersRoutes } from "./users-routes"

const wizardsRoutes: RouteDef[] = [
  ...dealWizardRoutes,
  ...onboardingRoutes,
]
export const dashboardProjectsRoutes: RouteDef[] = [{ pattern: "/dashboards/projects", title: "Projects dashboard", permission: "projects:read", render: page(ProjectsDashboard) }]
export const dashboardSupportRoutes: RouteDef[] = [{ pattern: "/dashboards/support", title: "Support dashboard", permission: "support:read", render: page(SupportDashboard) }]
export const dashboardFilesRoutes: RouteDef[] = [{ pattern: "/dashboards/files", title: "Files dashboard", permission: "files:read", render: page(FilesDashboard) }]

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
