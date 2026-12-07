/* The workspace apps and business pages in navigation order. */
import { calendarRoutes } from "./calendar"
import { chatRoutes } from "./chat"
import { dashboardFilesRoutes } from "./dashboard-files"
import { dashboardProjectsRoutes } from "./dashboard-projects"
import { dashboardSupportRoutes } from "./dashboard-support"
import { helpCenterRoutes } from "./help-center"
import { faqRoutes } from "./faq"
import { pricingRoutes } from "./pricing"
import { checkoutRoutes } from "./checkout"
import { frontPagesRoutes } from "./front-pages"
import { invoicesRoutes } from "./invoices"
import { subscriptionsRoutes } from "./subscriptions"
import { ticketsRoutes } from "./tickets"
import { crmContactsRoutes } from "./crm-contacts"
import { crmCompaniesRoutes } from "./crm-companies"
import { crmDealsRoutes } from "./crm-deals"
import { crmLeadsRoutes } from "./crm-leads"
import { crmActivitiesRoutes } from "./crm-activities"
import { dealWizardRoutes } from "./deal-wizard"
import { usersRoutes } from "./users"
import { rolesRoutes } from "./roles"
import { hiringRoutes } from "./hiring"
import { blogRoutes } from "./blog"
import { profilesRoutes } from "./profiles"
import { feedRoutes } from "./feed"
import { onboardingRoutes } from "./onboarding-wizard"
import { filesRoutes } from "./files"
import { mailRoutes } from "./mail"
import { notesRoutes } from "./notes"
import { projectsRoutes } from "./projects"
import { tasksRoutes } from "./tasks"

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
  ...checkoutRoutes,
  ...faqRoutes,
  ...dealWizardRoutes,
  ...onboardingRoutes,
  ...profilesRoutes,
  ...frontPagesRoutes,
  ...dashboardProjectsRoutes,
  ...dashboardSupportRoutes,
  ...dashboardFilesRoutes,
]
