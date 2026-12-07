import { h } from "vue"

import DealWizard from "./crm/DealWizard.vue"
import type { RouteDef } from "./router"

export const dealWizardRoutes: RouteDef[] = [{
  pattern: "/wizards/deal", title: "Create deal", permission: "crm:write",
  crumbs: () => [{ label: "Deals", to: "/crm/deals" }, { label: "Create deal" }],
  render: () => h(DealWizard),
}]
