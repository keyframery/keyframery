"use client"

import type { Folder, Item } from "fumadocs-core/page-tree"
import {
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  useFolderDepth,
} from "fumadocs-ui/components/sidebar/base"
import { useTreePath } from "fumadocs-ui/contexts/tree"
import { useEffect, useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"
import { NewBadge } from "@site/components/docs/new-badge"

const row = "relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0"
const hover = "transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none"
const link = "data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors"
const activeBar = "data-[active=true]:before:content-[''] data-[active=true]:before:bg-fd-primary data-[active=true]:before:absolute data-[active=true]:before:w-px data-[active=true]:before:inset-y-2.5 data-[active=true]:before:inset-s-2.5"

function indent(depth: number) {
  return { paddingInlineStart: `calc(${2 + 3 * depth} * var(--spacing))` }
}

export function DocsSidebarItem({ item }: { item: Item & { newRelease?: boolean } }) {
  const active = useTreePath().includes(item)
  const depth = useFolderDepth()
  return (
    <SidebarItem
      href={item.url}
      active={active}
      external={item.external}
      icon={item.icon}
      className={cn(row, hover, link, depth > 0 && activeBar)}
      style={indent(depth)}
      aria-description={item.newRelease ? "New" : undefined}
    >
      {item.name}
      {item.newRelease && <NewBadge decorative />}
    </SidebarItem>
  )
}

export function DocsSidebarFolder({ item, children }: { item: Folder; children: ReactNode }) {
  const path = useTreePath()
  const depth = useFolderDepth()
  const [initial, setInitial] = useState(true)
  useEffect(() => setInitial(false), [])

  const category = item.$id?.startsWith("keyframery-")
  // Fumadocs combines defaultOpen and active. Make the category default mount-only so
  // entering a closed folder can still trigger the native active-path opening later.
  const defaultOpen = category && !initial ? false : item.defaultOpen

  return (
    <SidebarFolder active={path.includes(item)} collapsible={item.collapsible} defaultOpen={defaultOpen}>
      {item.index ? (
        <SidebarFolderLink
          href={item.index.url}
          active={path.includes(item.index)}
          external={item.index.external}
          className={cn(row, hover, link, "w-full", depth > 0 && activeBar)}
          style={indent(depth)}
        >
          {item.icon}{item.name}
        </SidebarFolderLink>
      ) : (
        <SidebarFolderTrigger className={cn(row, "w-full", item.collapsible !== false && hover)} style={indent(depth)}>
          {item.icon}{item.name}
        </SidebarFolderTrigger>
      )}
      <SidebarFolderContent className={cn(
        "relative flex flex-col gap-0.5 pt-0.5",
        depth === 0 && "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:inset-s-2.5",
      )}>
        {children}
      </SidebarFolderContent>
    </SidebarFolder>
  )
}
