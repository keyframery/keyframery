"use client"

import { CreateDealWizard } from "./deal-wizard"
import { OnboardingWizard } from "./onboarding-wizard"
import type { RouteDef } from "./router"

export const wizardsRoutes: RouteDef[] = [
  {
    pattern: "/wizards/deal",
    title: "Create deal",
    permission: "crm:write",
    crumbs: () => [{ label: "Deals", to: "/crm/deals" }, { label: "Create deal" }],
    // The server path has no query, so initialize linked records when the browser address is read.
    render: ({ query }) => (
      <CreateDealWizard key={JSON.stringify([query.get("company"), query.get("contact"), query.get("stage")])} />
    ),
  },
  { pattern: "/wizards/onboarding", title: "Onboarding", permission: "settings:write", render: () => <OnboardingWizard /> },
]
