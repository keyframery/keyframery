import Link from "next/link"

import { frameworks } from "@site/lib/frameworks"
import { type UiFramework, uiFrameworks } from "@site/lib/ui-frameworks"
import { cn } from "@/lib/utils"

const tile = "kf-article-tile"

/** Every framework guide as a tile: its logo over its name. */
export function FrameworkGrid() {
  return (
    <div className="not-prose mt-8 grid gap-3 sm:grid-cols-2">
      {frameworks.map((framework) => (
        <Link key={framework.slug} href={`/docs/installation/${framework.slug}`} className={cn(tile, "flex w-full items-center gap-4 p-5")}>
          <svg role="img" aria-hidden viewBox={framework.viewBox} xmlns="http://www.w3.org/2000/svg" className="size-6" fill="currentColor">
            {framework.paths.map((d) => (
              <path key={d.slice(0, 24)} d={d} />
            ))}
          </svg>
          <span className="text-sm font-medium">{framework.name}</span>
        </Link>
      ))}
    </div>
  )
}

/** The ways to start, each jumping to its section on the page. */
export function StartingPoints({ items }: { items: { href: string; title: string; description: string }[] }) {
  return (
    <div className={cn("not-prose mt-6 grid gap-3", items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
      {items.map((item) => (
        <a key={item.href} href={item.href} className={cn(tile, "flex flex-col items-start gap-1 p-6 text-sm")}>
          <span className="font-medium">{item.title}</span>
          <span className="leading-relaxed text-muted-foreground">{item.description}</span>
        </a>
      ))}
    </div>
  )
}

function Mark({ framework, className }: { framework: Pick<UiFramework, "viewBox" | "paths">; className?: string }) {
  return (
    <svg role="img" aria-hidden viewBox={framework.viewBox} xmlns="http://www.w3.org/2000/svg" className={className} fill="currentColor">
      {framework.paths.map((d) => (
        <path key={d.slice(0, 24)} d={d} />
      ))}
    </svg>
  )
}

/** The UI framework you build with, at the top of /docs/installation. The current one is marked; a supported
    one links to its guide; one we don't support yet says so and isn't a link. */
export function UiFrameworkPicker({ current = "react" }: { current?: string }) {
  return (
    <nav aria-label="UI framework" className="not-prose mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {uiFrameworks.map((framework) => {
        const isCurrent = framework.slug === current
        const body = (
          <>
            <Mark framework={framework} className="size-7" />
            <span className="mt-2.5 text-[13.5px] font-medium">{framework.name}</span>
            {!framework.supported && <span className="mt-1 text-[11.5px] text-muted-foreground">Coming soon</span>}
          </>
        )
        const layout = "flex min-h-28 flex-col items-center justify-center px-3 py-5 text-center max-sm:last:col-span-2"
        if (!framework.supported)
          return (
            <div key={framework.slug} aria-disabled="true" className={cn(tile, layout)}>
              {body}
            </div>
          )
        return (
          <Link
            key={framework.slug}
            href={framework.slug === "react" ? "/docs/installation" : `/docs/installation/${framework.slug}`}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(tile, layout)}
          >
            {body}
          </Link>
        )
      })}
    </nav>
  )
}
