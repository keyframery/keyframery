import OnboardingWizard from "./onboarding-wizard.svelte"
import { page, type RouteDef } from "./router.svelte"

export const onboardingRoutes: RouteDef[] = [
  { pattern: "/wizards/onboarding", title: "Onboarding", permission: "settings:write", render: page(OnboardingWizard) },
]
