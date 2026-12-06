"use client"

/* Small parts the team pages share: a list of facts, a section card and an empty note. */

import type { ReactNode } from "react"

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

import { team as seededTeam } from "./data/workspace"
import { translate, useLanguage, type Language } from "./i18n"

/** A record's facts as label and value rows. */
export function Facts({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("grid gap-3 text-[13px]", className)}>{children}</dl>
}

export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium wrap-anywhere">{children}</dd>
    </div>
  )
}

/** A titled card: the section's heading is an h2 so the page outline stays in order. */
export function Section({ title, description, action, children, className, contentClassName, level = 2 }: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
  level?: 2 | 3
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle render={level === 2 ? <h2 /> : <h3 />}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  )
}

export function Quiet({ children }: { children: ReactNode }) {
  return <p className="py-2 text-[13px] text-muted-foreground">{children}</p>
}

/** Translates sample data (a department, a role, an industry) when the dictionary has it, and keeps it as written otherwise. */
/** A member's job title in the reader's language when it is still the sample one; a title someone typed shows as written. */
export function memberTitle(member: { id: string; title: string }, language: Language) {
  return seededTeam.some((seed) => seed.id === member.id && seed.title === member.title) ? translate(language, member.title) : member.title
}

export function useDataText() {
  const language = useLanguage()
  return (text: string) => translate(language, text)
}
