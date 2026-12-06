import { h } from "vue"

import type { RouteDef } from "./router"
import OnboardingWizard from "./onboarding/OnboardingWizard.vue"

export const onboardingRoutes: RouteDef[] = [
  { pattern: "/wizards/onboarding", title: "Onboarding", permission: "settings:write", render: () => h(OnboardingWizard) },
]
