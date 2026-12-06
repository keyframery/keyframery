"use client"

import { OnboardingWizard } from "./onboarding-wizard"
import { placeholder } from "./placeholder"
import type { RouteDef } from "./router"

export const wizardsRoutes: RouteDef[] = [
  placeholder("/wizards/deal", "Create deal", { permission: "crm:write" }),
  { pattern: "/wizards/onboarding", title: "Onboarding", permission: "settings:write", render: () => <OnboardingWizard /> },
]
