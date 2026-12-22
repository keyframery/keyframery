import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"
import { Coffee } from "lucide-react"

import { CreateNavButton } from "@site/components/create-nav-button"
import { NewBadge } from "@site/components/docs/new-badge"
import { GitHubStars } from "@site/components/github-stars"
import { LogoMark } from "@site/components/logo"
import { ResourcesMenu } from "@site/components/resources-menu"
import { isNewDocsPage } from "./new-releases"
import { SUPPORT } from "./shared"

export const resources = [
  { text: "Motion styles", url: "/docs/motion-styles" },
  { text: "AI tools", url: "/docs/ai-tools" },
  { text: "Labs", url: "/labs" },
  { text: "Blog", url: "/blog", active: "nested-url" },
  SUPPORT,
] as const

export function SupportNavLink() {
  return (
    <a
      href={SUPPORT.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={SUPPORT.text}
      title={SUPPORT.text}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <Coffee aria-hidden className="size-4" strokeWidth={1.8} />
    </a>
  )
}

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <LogoMark className="size-[18px]" />
          <span className="kf-brand-name">Keyframery</span>
        </span>
      ),
      children: (
        <div className="absolute top-7 right-[88px] hidden -translate-y-1/2 items-center gap-1 max-sm:in-[#nd-nav]:flex in-[#nd-subnav]:flex">
          <SupportNavLink />
          <CreateNavButton />
        </div>
      ),
    },
    links: [
      { text: "Docs", url: "/docs", active: "url" },
      { text: "Components", url: "/docs/components", active: "nested-url" },
      ...([["Interactions", "/docs/interactions"], ["Blocks", "/docs/blocks"]] as const).map(([name, url]) => ({
        text: isNewDocsPage(url) ? <span className="kf-release-link">{name} <NewBadge decorative /></span> : name,
        url, active: "nested-url" as const,
      })),
      { text: "Templates", url: "/docs/templates", active: "nested-url" },
      { type: "custom", on: "nav", children: <li><ResourcesMenu links={resources} /></li> },
      // On small screens Fumadocs already has a drawer. Keep its links one tap away.
      ...resources.map((item) => ({ ...item, on: "menu" as const })),
      { type: "custom", secondary: true, on: "nav", children: <CreateNavButton /> },
      { type: "custom", secondary: true, on: "nav", children: <SupportNavLink /> },
      { type: "custom", secondary: true, children: <GitHubStars /> },
    ],
  }
}
