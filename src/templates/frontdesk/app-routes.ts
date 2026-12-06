import { mailRoutes } from "./mail"
import { chatRoutes } from "./chat"
import { calendarRoutes } from "./calendar"
import { tasksRoutes } from "./tasks"
import { projectsRoutes } from "./projects"
import { filesRoutes } from "./files"
import { notesRoutes } from "./notes"
import { crmContactsRoutes } from "./crm-contacts"
import { crmCompaniesRoutes } from "./crm-companies"
import { crmDealsRoutes } from "./crm-deals"
import { crmLeadsRoutes } from "./crm-leads"
import { crmActivitiesRoutes } from "./crm-activities"
import { invoicesRoutes } from "./invoices"
import { subscriptionsRoutes } from "./subscriptions"
import { ticketsRoutes } from "./tickets"
import { helpCenterRoutes } from "./help-center"
import { usersRoutes } from "./users"
import { rolesRoutes } from "./roles"
import { hiringRoutes } from "./hiring"
import { blogRoutes } from "./blog"
import { feedRoutes } from "./feed"
import { pricingRoutes } from "./pricing"
import { faqRoutes } from "./faq"
import { wizardsRoutes } from "./wizards"
import { profilesRoutes } from "./profiles"
import { frontPagesRoutes } from "./front-pages"
import { dashboardProjectsRoutes } from "./dashboard-projects"
import { dashboardSupportRoutes } from "./dashboard-support"
import { dashboardFilesRoutes } from "./dashboard-files"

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
