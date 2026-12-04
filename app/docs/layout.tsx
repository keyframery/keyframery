import { DocsLayout } from "fumadocs-ui/layouts/docs"

import { GitHubStarsMark, githubLabel } from "@site/components/github-stars"
import { baseOptions } from "@site/lib/layout.shared"
import { getDocsNavigation } from "@site/lib/docs-navigation"
import { isNewDocsPage } from "@site/lib/new-releases"
import { REPO } from "@site/lib/shared"
import type { Node } from "fumadocs-core/page-tree"

import { SidebarActiveIntoView } from "./sidebar-active-into-view"
import { DocsSidebarFolder, DocsSidebarItem } from "./sidebar-tree"
import { StarPrompt } from "./star-prompt"

function withReleaseBadges(nodes: Node[]): Node[] {
  return nodes.map((node) => {
    if (node.type === "folder") return { ...node, children: withReleaseBadges(node.children) }
    if (node.type === "page" && isNewDocsPage(node.url)) return { ...node, newRelease: true }
    return node
  })
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const options = baseOptions()
  const tree = getDocsNavigation()
  // The page tree already contains the docs destinations; keep only site-level exits here.
  const links = options.links?.filter((item) => item.type !== "custom" && (!("url" in item) || !item.url?.startsWith("/docs")))
  // The sidebar footer shows only icon links, so GitHub (with its star count) goes in as one, beside the theme toggle.
  links?.push({ type: "icon", url: REPO, text: "GitHub", label: githubLabel, external: true, icon: <GitHubStarsMark /> })
  return (
    <DocsLayout
      tree={{ ...tree, children: withReleaseBadges(tree.children) }}
      {...options}
      nav={{ ...options.nav, children: undefined }}
      links={links}
      sidebar={{ defaultOpenLevel: 0, components: { Item: DocsSidebarItem, Folder: DocsSidebarFolder } }}
    >
      <SidebarActiveIntoView />
      <StarPrompt />
      {children}
    </DocsLayout>
  )
}
