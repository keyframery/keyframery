import type { Node } from "fumadocs-core/page-tree"
import { DocsLayout } from "fumadocs-ui/layouts/docs"
import { LinkItem } from "fumadocs-ui/layouts/shared"
import { FullSearchTrigger, SearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger"
import { ThemeSwitch } from "fumadocs-ui/layouts/shared/slots/theme-switch"
import {
  BookOpen, Boxes, CalendarDays, Columns2, Compass, Download, GalleryHorizontal, Gauge,
  Image, Layers, Library, ListFilter, MousePointer2, PanelsTopLeft, Rows3, ScrollText,
  Sparkles, SquareDashed, Table2, TextCursorInput, TriangleAlert, Waypoints, type LucideIcon,
} from "lucide-react"

import { CreateNavButton } from "@site/components/create-nav-button"
import { GitHubStars, GitHubStarsMark, githubLabel } from "@site/components/github-stars"
import { getDocsNavigation } from "@site/lib/docs-navigation"
import { ResourcesMenu } from "@site/components/resources-menu"
import { baseOptions, resources, SupportNavLink } from "@site/lib/layout.shared"
import { isNewDocsPage } from "@site/lib/new-releases"
import { REPO } from "@site/lib/shared"

import { SidebarActiveIntoView } from "./sidebar-active-into-view"
import { DocsSidebarFolder, DocsSidebarItem } from "./sidebar-tree"
import { StarPrompt } from "./star-prompt"

import "./docs.css"

const sections: Record<string, LucideIcon> = {
  "Get started": BookOpen, Interactions: MousePointer2, Blocks: Layers, Templates: PanelsTopLeft, Motion: Gauge,
  Components: Boxes, Guides: Library, Reference: ScrollText,
}
const categories: Record<string, LucideIcon> = {
  Installation: Download, Actions: MousePointer2, Forms: TextCursorInput, Menus: ListFilter,
  Overlays: Layers, Navigation: Compass, Disclosure: Rows3, Display: GalleryHorizontal,
  Feedback: TriangleAlert, Dates: CalendarDays, Layout: SquareDashed, Media: Image,
  Data: Table2, Workspace: Columns2, AI: Sparkles, Motion: Waypoints,
}

// Add navigation details once per section. The index, URLs and active path stay with Fumadocs.
function navigationTree(nodes: Node[]): Node[] {
  return nodes.map((node) => {
    if (node.type === "page") return isNewDocsPage(node.url) ? { ...node, newRelease: true } : node
    const Icon = typeof node.name === "string" && (node.type === "folder" ? categories : sections)[node.name]
    const icon = Icon ? <Icon aria-hidden strokeWidth={1.65} /> : node.icon
    return node.type === "folder" ? { ...node, icon, children: navigationTree(node.children) } : { ...node, icon }
  })
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const options = baseOptions()
  const tree = getDocsNavigation()
  const links = options.links?.filter((item) => item.type !== "custom" && (!("url" in item) || !item.url?.startsWith("/docs")))
  links?.push({ type: "icon", url: REPO, text: "GitHub", label: githubLabel, external: true, icon: <GitHubStarsMark /> })
  return (
    <DocsLayout
      tree={{ ...tree, children: navigationTree(tree.children) }}
      {...options}
      links={links}
      sidebar={{ defaultOpenLevel: 0, components: { Item: DocsSidebarItem, Folder: DocsSidebarFolder } }}
    >
      <nav aria-label="Site navigation" className="kf-doc-nav">
        {options.links?.map((item) => item.on !== "menu" && (!item.type || item.type === "main") && (
          <LinkItem key={item.url} item={item} className="kf-doc-destination">{item.text}</LinkItem>
        ))}
        <ResourcesMenu links={resources} />
        <div className="kf-doc-tools">
          <SupportNavLink />
          <GitHubStars />
          <ThemeSwitch mode="light-dark" />
          <FullSearchTrigger className="kf-doc-search" />
          <SearchTrigger />
        </div>
        <CreateNavButton />
      </nav>
      <SidebarActiveIntoView />
      <StarPrompt />
      {children}
    </DocsLayout>
  )
}
