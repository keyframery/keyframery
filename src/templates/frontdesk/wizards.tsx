"use client"

import { placeholder } from "./placeholder"

export const wizardsRoutes = [
  placeholder("/wizards/deal", "Create deal", { permission: "crm:write" }),
  placeholder("/wizards/onboarding", "Onboarding", { permission: "settings:write" }),
]
