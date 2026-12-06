"use client"

import { AppearanceSections } from "./appearance"
import { translate, useLanguage } from "./i18n"
import { PageHeader, pageStack } from "./kit"
import { PlaceholderPage } from "./placeholder"

export function SettingsPage({ section }: { section: string }) {
  const language = useLanguage()
  if (section !== "appearance") return <PlaceholderPage title="Settings" />
  return <div className={pageStack}><PageHeader title={translate(language, "Appearance")} /><AppearanceSections className="max-w-lg" /></div>
}
