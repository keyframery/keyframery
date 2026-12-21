import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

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

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <LogoMark className="size-[18px]" />
          <span className="kf-brand-name">Keyframery</span>
        </span>
      ),
      /* On a phone the header keeps only search and the menu, so the plus sits beside them. */
      children: <CreateNavButton className="absolute top-7 right-[88px] -translate-y-1/2 sm:hidden" />,
    },
    links: [
      { text: "Docs", url: "/docs", active: "url" },
      { text: "Components", url: "/docs/components", active: "nested-url" },
      {
        text: isNewDocsPage("/docs/interactions")
          ? <span className="kf-release-link">Interactions <NewBadge decorative /></span>
          : "Interactions",
        url: "/docs/interactions",
        active: "nested-url",
      },
      { text: "Templates", url: "/docs/templates", active: "nested-url" },
      { type: "custom", on: "nav", children: <li><ResourcesMenu links={resources} /></li> },
      // On small screens Fumadocs already has a drawer. Keep its links one tap away.
      ...resources.map((item) => ({ ...item, on: "menu" as const })),
      { type: "custom", secondary: true, on: "nav", children: <CreateNavButton /> },
      { type: "custom", secondary: true, children: <GitHubStars /> },
    ],
  }
}
