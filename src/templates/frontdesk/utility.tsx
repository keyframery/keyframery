"use client"

import { Button } from "@/components/ui/button"

import { AuthFrame } from "./auth"
import { PageHeader } from "./kit"
import { useLink } from "./router"

const titles = {
  "coming-soon": "Coming soon",
  maintenance: "Maintenance",
  terms: "Terms of service",
  timeline: "Timeline",
} as const

export function UtilityPage({ page }: { page: keyof typeof titles }) {
  const home = useLink("/")
  if (page === "timeline") return <PageHeader title={titles[page]} />
  return (
    <AuthFrame title={titles[page]} description="Larkspur scheduling">
      <Button variant="primary" size="lg" render={<a {...home} />}>Back to the dashboard</Button>
    </AuthFrame>
  )
}
