"use client"

import { LayoutGrid } from "lucide-react"

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

import { translate, useLanguage } from "./i18n"
import { icon, PageHeader, pageStack } from "./kit"
import type { Permission } from "./data"
import type { RouteDef } from "./router"

export function PlaceholderPage({ title }: { title: string }) {
  const language = useLanguage()
  return (
    <div className={pageStack}>
      <PageHeader title={translate(language, title)} />
      <Empty className="min-h-56 rounded-[14px] border border-dashed border-border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><LayoutGrid {...icon} /></EmptyMedia>
          <EmptyTitle>{translate(language, "This page is in preparation.")}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export function placeholder(pattern: string, title: string, options: Pick<RouteDef, "permission" | "layout" | "auth"> = {}): RouteDef {
  return {
    pattern, title, ...options,
    render: () => options.layout === "bare"
      ? <main className="mx-auto w-full max-w-5xl px-4 py-8 [--fd-section:1.75rem] sm:px-8"><PlaceholderPage title={title} /></main>
      : <PlaceholderPage title={title} />,
  }
}

export function records(path: string, title: string, record: string, permission: Permission): RouteDef[] {
  return [
    placeholder(path, title, { permission }),
    placeholder(`${path}/:id`, record, { permission }),
  ]
}
