"use client"

import { PlaceholderPage } from "./placeholder"

const titles = { overview: "Overview", analytics: "Analytics", sales: "CRM / Sales", revenue: "Revenue" }

export function Dashboard({ view }: { view: keyof typeof titles }) {
  return <PlaceholderPage title={titles[view]} />
}
