"use client"

import { ArrowUpRight, Search, Star } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

import { ComponentArt } from "./component-art"
import { NewBadge } from "./new-badge"

type ComponentEntry = {
  slug: string
  name: string
  group: string
  description: string
  sdk: string | null
  core: boolean
  moves: [string, string][]
  newRelease?: boolean
}

/* Most visited by real visitors (Microsoft Clarity, 2-4 Dec 2026), plus the newest flagship. Shown first so a
   visitor who lands here finds a strong starting point in seconds; they left this page after 10 s on average. */
const POPULAR = ["button", "data-table", "chart", "event-calendar", "agent-pointer", "autocomplete"]

function ComponentCard({ entry, featured = false }: { entry: ComponentEntry; featured?: boolean }) {
  return (
    <Link
      href={`/docs/components/${entry.slug}`}
      prefetch={false}
      data-featured={featured}
      aria-description={entry.newRelease ? "New" : undefined}
      className="kf-catalog-card min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {featured && <ComponentArt slug={entry.slug} />}
      <span className="kf-catalog-name">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold tracking-tight">{entry.name}</span>
          {entry.newRelease && <NewBadge size="regular" decorative />}
        </span>
        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 kf-catalog-arrow text-muted-foreground" />
      </span>
      <span className="kf-catalog-description line-clamp-2">{entry.description}</span>
      {!featured && <span className="kf-catalog-motion">
        {(entry.sdk || entry.core) && <span className="text-foreground">UI SDK</span>}
        {[...new Set(entry.moves.map(([move]) => move))].slice(0, 2).map((move) => <span key={move}>{move}</span>)}
      </span>}
    </Link>
  )
}

/** The catalog stays on the server; only the small, serializable browsing index crosses over. */
export function ComponentBrowser({ entries, groups }: { entries: ComponentEntry[]; groups: string[] }) {
  const [query, setQuery] = React.useState("")
  const [selected, setSelected] = React.useState("All")
  const search = query.trim().toLowerCase()
  const filtered = entries.filter((entry) =>
    (selected === "All" || entry.group === selected) &&
    `${entry.name} ${entry.description} ${entry.group} ${entry.moves.map(([move]) => move).join(" ")}`.toLowerCase().includes(search),
  )

  return (
    <div id="browse" className="kf-catalog not-prose mt-4 scroll-mt-28 space-y-10">
      <div className="kf-catalog-toolbar">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <InputGroup className="w-full max-w-lg [--input-height:2.625rem] [--input-surface:var(--doc-surface)]">
            <Search aria-hidden="true" />
            <Input type="search" aria-label="Search components" placeholder="Search components or motion…" value={query} onValueChange={setQuery} />
            <InputClear aria-label="Clear component search" />
          </InputGroup>
          <NativeSelect
            wrapperClassName="kf-category-select"
            aria-label="Filter components by category"
            value={selected}
            onValueChange={setSelected}
          >
            <NativeSelectOption value="All">All categories</NativeSelectOption>
            {groups.map((group) => <NativeSelectOption key={group} value={group}>{group}</NativeSelectOption>)}
          </NativeSelect>
          <p role="status" className="text-[12px] text-muted-foreground tabular-nums">
            {filtered.length} of {entries.length} components
          </p>
        </div>
        <div role="group" aria-label="Filter components by category" className="kf-catalog-filter flex flex-wrap gap-1.5">
          {["All", ...groups].map((group) => (
            <Button
              key={group}
              size="sm"
              variant="ghost"
              aria-pressed={selected === group}
              onClick={() => setSelected(group)}
              className="rounded-lg px-2.5"
            >
              {group}
            </Button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="text-sm font-medium">No components found</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different name or browse every category.</p>
          <Button variant="ghost" className="mt-4" onClick={() => { setQuery(""); setSelected("All") }}>Clear filters</Button>
        </div>
      ) : <>
      {selected === "All" && !search && (
        <section id="popular" aria-labelledby="popular-title" className="scroll-mt-24 space-y-3">
          <h2 id="popular-title" className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Star aria-hidden className="size-4" />Popular</h2>
          <div className="kf-catalog-grid">
            {POPULAR.flatMap((slug) => entries.filter((entry) => entry.slug === slug)).map((entry) => <ComponentCard key={entry.slug} entry={entry} featured />)}
          </div>
        </section>
      )}
      {groups.map((group) => {
        const items = filtered.filter((entry) => entry.group === group)
        if (!items.length) return null
        return (
          <section key={group} id={group.toLowerCase().replace(/\s+/g, "-")} aria-label={group} className="scroll-mt-24 space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
              {group} <span className="text-[12px] text-muted-foreground tabular-nums">{items.length}</span>
            </h2>
            <div className="kf-catalog-grid">
              {items.map((entry) => (
                <ComponentCard key={entry.slug} entry={entry} />
              ))}
            </div>
          </section>
        )
      })}
      </>}
    </div>
  )
}
