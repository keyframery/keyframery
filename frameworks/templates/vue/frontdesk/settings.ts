/* Account and workspace settings: one page with a section per address (/settings/profile, /settings/security, ...). */
import type { Component } from "vue"

import ApiKeysSettings from "./settings/ApiKeysSettings.vue"
import AppearanceSettings from "./settings/AppearanceSettings.vue"
import BillingSettings from "./settings/BillingSettings.vue"
import ConnectionsSettings from "./settings/ConnectionsSettings.vue"
import DataExportSettings from "./settings/DataExportSettings.vue"
import NotificationSettings from "./settings/NotificationSettings.vue"
import ProfileSettings from "./settings/ProfileSettings.vue"
import SecuritySettings from "./settings/SecuritySettings.vue"
import TeamSettings from "./settings/TeamSettings.vue"

export { default as SettingsPage } from "./settings/SettingsPage.vue"

export const sections: readonly { id: string; label: string; description: string; Component: Component }[] = [
  { id: "profile", label: "Profile", description: "Your photo and contact details.", Component: ProfileSettings },
  { id: "security", label: "Security", description: "Password, two-step sign-in and active sessions.", Component: SecuritySettings },
  { id: "billing", label: "Billing & plans", description: "Your plan, payment methods and billing history.", Component: BillingSettings },
  { id: "notifications", label: "Notifications", description: "Choose which updates you receive and where they go.", Component: NotificationSettings },
  { id: "connections", label: "Connections", description: "Connect Larkspur with the tools your team uses.", Component: ConnectionsSettings },
  { id: "api-keys", label: "API keys", description: "Manage access for scripts and integrations.", Component: ApiKeysSettings },
  { id: "appearance", label: "Appearance", description: "Theme, layout, language and motion.", Component: AppearanceSettings },
  { id: "team", label: "Team & members", description: "Invite teammates and manage workspace access.", Component: TeamSettings },
  { id: "data-export", label: "Data export", description: "Download a copy of your workspace records.", Component: DataExportSettings },
]

export const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
  .map((value) => ({ value, label: value.split("/")[1].replaceAll("_", " ") }))
