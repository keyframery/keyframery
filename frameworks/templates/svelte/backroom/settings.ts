export { default as SettingsPage } from "./settings-page.svelte"

export const SETTINGS_SECTIONS = [
  { to: "/settings", label: "Store details", hint: "Name, contact details, address and tax" },
  { to: "/settings/account", label: "Account", hint: "Your profile, password and two-step sign-in" },
  { to: "/settings/appearance", label: "Appearance", hint: "Theme, layout, direction and motion" },
  { to: "/settings/notifications", label: "Notifications", hint: "Which emails the store sends you" },
  { to: "/settings/team", label: "Team and roles", hint: "Who can sign in, and what they can do" },
  { to: "/settings/billing", label: "Billing", hint: "Your plan, usage, card and invoices" },
] as const
