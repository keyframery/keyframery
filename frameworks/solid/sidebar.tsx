import { omit, createContext, useContext } from "solid-js"
import { type ComponentProps } from "@solidjs/web"
import { type SpeedProps, useSpeedStyle } from "./lib/speed"

export * from "./lib/sidebar-parts"

/* Styled sidebar: the animated primitive plus the Keyframery look. A group can fold away with the
   collapsible's height and cascade: pass `collapsible` (and `defaultOpen`) to SidebarGroup. */

/* Theming: inherit these optional variables; unset values retain the original light/dark tokens.
   --sidebar-face: Sidebar surface (default: --muted at 45%; --card in dark).
   --sidebar-ink: Labels and text (default: --muted-foreground; --foreground for active text).
   --sidebar-key: Selected page surface (default: --background; --accent in dark).
   --sidebar-radius: Menu key corners (default: 9px).
   --sidebar-height: Menu item height (default: 2rem).
   --sidebar-width: Expanded sidebar width (default: 15rem).
   --sidebar-width-collapsed: Collapsed rail width (default: 3.5rem).
   --sidebar-width-mobile: Mobile sheet width (default: 17rem).
 */

import {
  Collapsible as CollapsibleRoot,
  CollapsiblePanel as CollapsiblePanelPart,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "./collapsible"
import {
  Sidebar as SidebarRoot,
  SidebarContent as SidebarContentPart,
  SidebarFooter as SidebarFooterPart,
  SidebarGroup as SidebarGroupPart,
  SidebarGroupContent as SidebarGroupContentPart,
  SidebarGroupLabel as SidebarGroupLabelPart,
  SidebarHeader as SidebarHeaderPart,
  SidebarInset as SidebarInsetPart,
  SidebarLabel,
  SidebarMenu as SidebarMenuPart,
  SidebarMenuBadge as SidebarMenuBadgePart,
  SidebarMenuButton as SidebarMenuButtonPart,
  SidebarMenuItem,
  SidebarProvider as SidebarProviderPart,
  SidebarTrigger as SidebarTriggerPart,
  useSidebar,
} from "./lib/sidebar-parts"
import { cn, withClass } from "./lib/utils"

/* Adds the look to a `class` that may be a function of the part's state. */
function look(value: unknown, ...base: string[]) { return withClass(cn(...base), value) }

const GroupContext = createContext(false)

function SidebarProvider(input: ComponentProps<typeof SidebarProviderPart> & SpeedProps) {
  const props = omit(input, "speed", "style")
  return <SidebarProviderPart style={useSpeedStyle(input.style, input.speed)} {...props} />
}

function Sidebar(input: ComponentProps<typeof SidebarRoot>) {
  const props = omit(input, "class")
  return (
    <SidebarRoot
      class={look(
        input.class,
        "bg-[var(--sidebar-face,color-mix(in_oklab,var(--muted)_45%,transparent))] text-[color:var(--sidebar-ink,var(--foreground))] shadow-[inset_-1px_0_0_rgb(0_0_0/0.07)] dark:bg-[var(--sidebar-face,var(--card))] dark:shadow-[inset_-1px_0_0_rgb(255_255_255/0.07)]",
        /* As a sheet over the page it is the same tone, made opaque, and lifts off with a shadow. */
        "data-mobile:bg-[var(--sidebar-face,color-mix(in_oklab,var(--muted)_45%,var(--background)))] data-mobile:shadow-[inset_-1px_0_0_rgb(0_0_0/0.07),16px_0_40px_-16px_rgb(0_0_0/0.3)] dark:data-mobile:bg-card dark:data-mobile:shadow-[inset_-1px_0_0_rgb(255_255_255/0.07),16px_0_40px_-12px_rgb(0_0_0/0.7)]",
      )}
      {...props} />
  )
}

function SidebarHeader(input: ComponentProps<typeof SidebarHeaderPart>) {
  const props = omit(input, "class")
  return <SidebarHeaderPart class={look(input.class, "flex h-12 shrink-0 items-center gap-2 px-2")} {...props} />
}

/* The key is the same surface as a selected tab: it lifts off the sidebar's well. */
function SidebarContent(input: ComponentProps<typeof SidebarContentPart>) {
  const props = omit(input, "class")
  return (
    <SidebarContentPart
      class={look(
        input.class,
        "flex flex-col gap-4 overflow-x-hidden overflow-y-auto px-2 py-1",
        "before:rounded-[var(--sidebar-radius,9px)] before:bg-[var(--sidebar-key,var(--background))] before:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)]",
        "dark:before:bg-[var(--sidebar-key,var(--accent))] dark:before:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]",
      )}
      {...props} />
  )
}

function SidebarGroup(input: ComponentProps<typeof SidebarGroupPart> & {
  /** The label becomes a trigger that folds the group away. */
  collapsible?: boolean
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const props = omit(input, "class", "collapsible", "defaultOpen", "open", "onOpenChange")
  const group = <SidebarGroupPart class={look(input.class, "flex flex-col")} {...props} />
  if (!input.collapsible) return group
  return (
    <GroupContext value>
      <CollapsibleRoot defaultOpen={(input.defaultOpen ?? true)} open={input.open} onOpenChange={input.onOpenChange}>
        {group}
      </CollapsibleRoot>
    </GroupContext>
  )
}

const labelLook = "flex h-7 w-full items-center gap-1 rounded-[8px] px-3 text-[11px] leading-none font-medium whitespace-nowrap text-[color:var(--sidebar-ink,var(--muted-foreground))]"

function SidebarGroupLabel(input: ComponentProps<typeof SidebarGroupLabelPart>) {
  const props = omit(input, "class", "children")
  const collapsible = useContext(GroupContext)
  if (!collapsible)
    return (
      <SidebarGroupLabelPart class={look(input.class, labelLook)} {...props}>
        {input.children}
      </SidebarGroupLabelPart>
    )
  return (
    <SidebarGroupLabelPart class={input.class} {...props}>
      <CollapsibleTriggerPart
        class={cn(
          labelLook,
          "group/sidebar-group cursor-pointer text-left outline-none select-none",
          "transition-[color,scale] duration-[calc(150ms*var(--kf-speed,1))] ease-house hover:text-[color:var(--sidebar-ink,var(--foreground))] active:scale-[calc(1-0.02*var(--kf-flourish,1))] motion-reduce:transition-none!",
          "focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {typeof input.children === "function" ? input.children({}) : input.children}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="size-3 -rotate-90 transition-[rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring group-data-open/sidebar-group:rotate-0 motion-reduce:transition-none!"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </CollapsibleTriggerPart>
    </SidebarGroupLabelPart>
  )
}

function SidebarGroupContent(input: ComponentProps<typeof SidebarGroupContentPart>) {
  const props = omit(input, "class")
  const collapsible = useContext(GroupContext)
  const content = <SidebarGroupContentPart class={input.class} {...props} />
  return collapsible ? <CollapsiblePanelPart>{content}</CollapsiblePanelPart> : content
}

function SidebarMenu(input: ComponentProps<typeof SidebarMenuPart>) {
  const props = omit(input, "class")
  return <SidebarMenuPart class={look(input.class, "flex flex-col gap-px")} {...props} />
}

/* 40px wide on the rail with the icon centred, so nothing moves sideways as the labels fold. */
function SidebarMenuButton(input: ComponentProps<typeof SidebarMenuButtonPart>) {
  const props = omit(input, "class")
  return (
    <SidebarMenuButtonPart
      class={look(
        input.class,
        "flex h-[var(--sidebar-height,2rem)] w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-[var(--sidebar-radius,9px)] px-3 text-left text-[13px] leading-none font-medium whitespace-nowrap text-[color:var(--sidebar-ink,var(--muted-foreground))] outline-none select-none",
        "not-data-active:hover:bg-foreground/[0.04] hover:text-[color:var(--sidebar-ink,var(--foreground))] data-active:text-[color:var(--sidebar-ink,var(--foreground))]",
        "focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-40",
        "[&>svg]:size-4 [&>svg]:shrink-0 [&>[data-slot=sidebar-label]]:min-w-0 [&>[data-slot=sidebar-label]]:flex-1 [&>[data-slot=sidebar-label]]:truncate",
      )}
      {...props} />
  )
}

function SidebarMenuBadge(input: ComponentProps<typeof SidebarMenuBadgePart>) {
  const props = omit(input, "class")
  return (
    <SidebarMenuBadgePart
      class={look(
        input.class,
        "ml-auto grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-foreground/[0.07] px-1.5 text-[11px] leading-none font-medium text-[color:var(--sidebar-ink,var(--muted-foreground))] tabular-nums",
      )}
      {...props} />
  )
}

function SidebarTrigger(input: ComponentProps<typeof SidebarTriggerPart>) {
  const props = omit(input, "class", "children")
  return (
    <SidebarTriggerPart
      class={look(
        input.class,
        "grid size-8 shrink-0 cursor-pointer place-items-center rounded-[8px] text-[color:var(--sidebar-ink,var(--muted-foreground))] outline-none hover:bg-foreground/[0.05] hover:text-[color:var(--sidebar-ink,var(--foreground))]",
        "focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4",
      )}
      {...props}
    >
      {input.children ?? (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" rx="2.5" />
          <path d="M6.5 2.5v11" />
        </svg>
      )}
    </SidebarTriggerPart>
  )
}

function SidebarFooter(input: ComponentProps<typeof SidebarFooterPart>) {
  const props = omit(input, "class")
  return (
    <SidebarFooterPart
      class={look(input.class, "shrink-0 p-2 shadow-[inset_0_1px_0_rgb(0_0_0/0.06)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]")}
      {...props} />
  )
}

function SidebarInset(input: ComponentProps<typeof SidebarInsetPart>) {
  const props = omit(input, "class")
  return <SidebarInsetPart class={look(input.class, "bg-background")} {...props} />
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
}
