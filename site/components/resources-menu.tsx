"use client"

import { ArrowUpRight, FlaskConical, Gauge, NotebookText, Sparkles } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink,
  NavigationMenuList, NavigationMenuTrigger, NavigationMenuViewport,
} from "@/components/ui/navigation-menu"
import { GitHubStarsMark, githubLabel } from "@site/components/github-stars"
import { REPO } from "@site/lib/shared"

const icons = { "/docs/motion-styles": Gauge, "/docs/ai-tools": Sparkles, "/labs": FlaskConical, "/blog": NotebookText }

export function ResourcesMenu({ links }: { links: readonly { text: string; url: keyof typeof icons }[] }) {
  const path = usePathname()
  const active = (url: string) => path === url || path.startsWith(url + "/")
  return (
    <NavigationMenu aria-label="Resource links" className="kf-resources" delay={120} closeDelay={160}>
      <NavigationMenuList>
        <NavigationMenuItem value="resources">
          <NavigationMenuTrigger data-active={links.some(({ url }) => active(url))} className="kf-resources-trigger">
            Resources
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="kf-resources-list">
              {links.map(({ text, url }) => {
                const Icon = icons[url]
                return (
                  <li key={url}>
                    <NavigationMenuLink render={<Link href={url} />} current={active(url)}>
                      <Icon size={16} strokeWidth={1.7} aria-hidden />{text}
                    </NavigationMenuLink>
                  </li>
                )
              })}
              <li>
                <NavigationMenuLink href={REPO} target="_blank" rel="noopener noreferrer" aria-label={githubLabel}>
                  <GitHubStarsMark label="GitHub" />
                  <ArrowUpRight size={14} aria-hidden className="ms-auto" />
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuViewport className="kf-resources-panel" align="center" sideOffset={10} />
    </NavigationMenu>
  )
}
