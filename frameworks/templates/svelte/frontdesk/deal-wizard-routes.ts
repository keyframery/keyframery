import CreateDealWizard from "./deal-wizard.svelte"
import { page, type RouteDef } from "./router.svelte"

export const dealWizardRoutes: RouteDef[] = [
  {
    pattern: "/wizards/deal", title: "Create deal", permission: "crm:write",
    crumbs: () => [{ label: "Deals", to: "/crm/deals" }, { label: "Create deal" }],
    render: page(CreateDealWizard, undefined, ({ query }) => JSON.stringify([query.get("company"), query.get("contact"), query.get("stage")])),
  },
]
