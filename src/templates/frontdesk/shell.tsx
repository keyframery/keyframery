"use client"

/* The frame every signed-in page sits in: the sidebar (a column, an icon rail, or a sheet on a
   phone), the sticky header, the skip link, the progress line on navigation, and the panels the
   header opens. Pages render inside <main>.

   Sidebar styles: "inset" sets the page on a raised sheet beside the sidebar, "floating" lifts the
   sidebar off the page, "plain" is a column with a hairline. Density "compact" tightens the page
   and the sidebar through CSS variables (--fd-*), so pages that use them follow. */

import { Button as ButtonPart } from "@ui-sdk/react/button"
import { useShortcut } from "@ui-sdk/react/shortcuts"
import { ChevronDown, Monitor, Moon, PanelTop, Search, SlidersHorizontal, Sun } from "lucide-react"
import * as React from "react"

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { KbdCombo } from "@/components/ui/kbd"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui/menu"
import { Separator } from "@/components/ui/separator"
import {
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
} from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import { HeaderAccount, ShortcutsDialog, SidebarAccount, SignOutDialog, WorkspaceSwitcher } from "./account"
import { useAsk } from "./ask"
import { askSafeBottom, useAskViewport } from "./ask-viewport"
import { AppearanceDrawer } from "./appearance"
import { CommandMenu } from "./command-menu"
import { count as formatCount } from "./format"
import { Notifications } from "./notifications"
import { nav, type NavGroup, type NavLink } from "./routes"
import { translate, useT } from "./i18n"
import { type Crumb, linkProps, useRouter } from "./router"
import { ShellStateProvider, useShellState } from "./shell-state"
import { type Appearance, type State, useStore } from "./store"

const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

/* ------------------------------------------------------------------ the frame */

export function Shell({ crumbs, children }: { crumbs: Crumb[]; children: React.ReactNode }) {
  const { state } = useStore()
  const a = state.appearance
  const { enabled: dockAsk } = useAsk()
  const viewport = useAskViewport()
  const viewportBottom = dockAsk && viewport.height ? `${viewport.top + viewport.height}px` : "100dvh"
  const { pageScroller } = useRouter()
  /* A rail by default between tablet and laptop widths; a column above. Nothing is remembered. */
  const [collapsed, setCollapsed] = React.useState(a.layout === "compact")
  React.useEffect(() => {
    const query = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
    const follow = () => setCollapsed(a.layout === "compact" || (a.layout !== "horizontal" && query.matches))
    follow()
    query.addEventListener("change", follow)
    return () => query.removeEventListener("change", follow)
  }, [a.layout])

  return (
    <ShellStateProvider>
      <SidebarProvider
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        mobileBreakpoint={768}
        data-sidebar-style={a.layout === "horizontal" ? "plain" : a.sidebar}
        data-layout={a.layout}
        data-skin={a.skin}
        data-cards={a.cards}
        data-density={a.density}
        style={{
          ...densityVars(a),
          "--fd-viewport-bottom": viewportBottom,
          "--fd-ask-dock": dockAsk ? `calc(3.75rem + ${askSafeBottom})` : "0px",
        } as React.CSSProperties}
        className={cn(
          "group/shell min-h-svh w-full text-foreground",
          /* Inset: the sidebar sits on the shell's tone and the page is a raised sheet. */
          "bg-background md:data-[sidebar-style=inset]:not-data-mobile:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))] md:dark:data-[sidebar-style=inset]:not-data-mobile:bg-card",
        )}
      >
        <SkipLink />
        <AppSidebar />
        <SidebarInset
          render={<div />}
          ref={dockAsk ? pageScroller : undefined}
          data-fd-scroll={dockAsk ? "" : undefined}
          className={cn(
            "flex min-h-svh min-w-0 flex-col",
            /* Keep the page above the launcher, including while it scrolls. */
            dockAsk && "h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] min-h-0! overflow-y-auto overscroll-contain scroll-pt-16 scroll-pb-4 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock)-0.5rem)]",

            "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:my-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:me-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:min-h-[calc(100svh-1rem)]",
            "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-[14px] md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] md:dark:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
          )}
        >
          <Header crumbs={crumbs} />
          <div className="flex min-w-0 flex-1">
            <main id="content" tabIndex={-1} className="mx-auto w-full min-w-0 max-w-[var(--fd-content-width)] flex-1 px-[var(--fd-page-x)] pt-[var(--fd-page-top)] pb-5 outline-none">
              <Replay>{children}</Replay>
            </main>
          </div>
        </SidebarInset>
        <ShellPanels />
      </SidebarProvider>
      <ProgressLine />
    </ShellStateProvider>
  )
}

/* The page, mounted afresh when the motion style or speed changed, so its numbers count up and its charts
   grow again in the new style. Page state that matters (filters, tabs, the period) lives in the address
   or the store, so nothing is lost. */
function Replay({ children }: { children: React.ReactNode }) {
  const { replay } = useShellState()
  return <React.Fragment key={replay}>{children}</React.Fragment>
}

/* Spacing that density changes. Pages read these too. */
function densityVars(a: Appearance) {
  const compact = a.density === "compact"
  return {
    "--fd-content-width": a.width === "boxed" ? "1040px" : "100%",
    "--fd-page-x": compact ? "1rem" : "clamp(1rem, 3vw, 2rem)",
    "--fd-page-top": compact ? "1rem" : "1.75rem",
    "--fd-gap": compact ? "0.75rem" : "1rem",
    "--fd-section": compact ? "1.25rem" : "1.75rem",
    /* A table row that holds a photo or two lines of text. One-line rows keep the table's own height. */
    "--fd-row-tall": compact ? "3rem" : "3.5rem",
    "--sidebar-height": compact ? "1.75rem" : "2rem",
    "--sidebar-width": a.layout === "two-column" ? "18rem" : "16rem",
    "--sidebar-width-collapsed": "3.5rem",
    "--sidebar-width-mobile": "18rem",
    "--stat-padding": compact ? "1rem" : "1.25rem",
    "--stat-value-size": compact ? "24px" : "28px",
    "--card-padding": compact ? "1rem" : "1.25rem",
  } as React.CSSProperties
}

function SkipLink() {
  const t = useT()
  return (
    <Button
      size="sm"
      render={<a href="#content" onClick={(event) => {
        const main = document.getElementById("content")
        if (!main) return
        event.preventDefault()
        main.focus()
      }} />}
      className="pointer-events-none fixed top-2 start-2 z-[60] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100"
    >
      {t("Skip to content")}
    </Button>
  )
}

/** A thin line across the top that runs on every navigation. */
function ProgressLine() {
  const { visits } = useRouter()
  if (!visits) return null
  return (
    <>
      <style href="fd-progress" precedence="default">
        {"@keyframes fd-progress{0%{scale:0 1;opacity:1}70%{scale:.92 1;opacity:1}100%{scale:1 1;opacity:0}}"}
      </style>
      <div
        key={visits}
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-[var(--chart-1)] opacity-0 animate-[fd-progress_calc(620ms*var(--kf-speed,1))_var(--ease-house)_forwards] rtl:origin-right motion-reduce:hidden"
      />
    </>
  )
}

/** The drawer and dialogs the header, menus and keyboard open. */
function ShellPanels() {
  const { open, setOpen } = useShellState()
  const { toggle } = useSidebar()
  useShortcut("mod+b", () => toggle())
  useShortcut("mod+k", () => setOpen("command", !open.command))
  return (
    <>
      <CommandMenu onToggleSidebar={toggle} />
      <AppearanceDrawer open={open.appearance} onOpenChange={(next) => setOpen("appearance", next)} />
      <ShortcutsDialog />
      <SignOutDialog />
    </>
  )
}

/* ------------------------------------------------------------------ the sidebar */

function useNavigation() {
  const router = useRouter()
  return nav.map((group) => ({ ...group, items: group.items.filter((item) => router.canOpen(item.to)) })).filter((group) => group.items.length)
}

const isActive = (path: string, to: string) =>
  path === to || (to !== "/" && path.startsWith(`${to}/`)) || (to === "/settings/profile" && path === "/settings")

function AppSidebar() {
  const { state } = useStore()
  const router = useRouter()
  const sidebar = useSidebar()
  const t = useT()
  const groups = useNavigation()
  const activeGroup = groups.find((group) => group.items.some(({ to }) => isActive(router.path, to))) ?? groups[0]
  const [selection, setSelection] = React.useState<{ path: string; label?: NavGroup["label"] }>()
  React.useLayoutEffect(() => setSelection(undefined), [router.path])
  const groupLabel = selection?.path === router.path ? selection.label : activeGroup?.label
  const group = groups.find(({ label }) => label === groupLabel)
  const choose = (label?: NavGroup["label"]) => setSelection({ path: router.path, label })
  const navRef = React.useRef<HTMLDivElement>(null)
  const isRail = sidebar.collapsed && !sidebar.isMobile
  const isTwoColumn = state.appearance.layout === "two-column" && !sidebar.isMobile && !isRail
  const hidden = state.appearance.layout === "horizontal" && !sidebar.isMobile
  React.useLayoutEffect(() => {
    if (hidden || isRail || (sidebar.isMobile && !sidebar.openMobile)) return
    const frame = requestAnimationFrame(() => {
      const viewport = navRef.current
      const active = viewport?.querySelector<HTMLElement>('[aria-current="page"]')
      if (!viewport || !active) return
      const row = active.getBoundingClientRect()
      const bounds = viewport.getBoundingClientRect()
      const style = getComputedStyle(viewport)
      const above = row.top - bounds.top - (parseFloat(style.scrollPaddingTop) || 0)
      const below = row.bottom - bounds.bottom + (parseFloat(style.scrollPaddingBottom) || 0)
      if (above < 0 || below > 0) viewport.scrollBy({ top: above < 0 ? above : below })
    })
    return () => cancelAnimationFrame(frame)
  }, [router.path, groupLabel, hidden, isRail, sidebar.isMobile, sidebar.openMobile])
  if (hidden) return null

  return (
    <Sidebar
      aria-label={t("Main navigation")}
      className={cn(
        "sticky top-0 h-svh max-md:not-data-mobile:hidden data-mobile:fixed data-mobile:h-svh",
        "rtl:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] rtl:data-mobile:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] rtl:group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock)-0.5rem)]",
        "rtl:data-mobile:right-0 rtl:data-mobile:left-auto rtl:data-mobile:translate-x-[calc(100%+48px)] rtl:data-mobile:data-open:translate-x-0",
        "rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(0_0_0/0.07)] dark:rtl:not-data-mobile:shadow-[inset_1px_0_0_rgb(255_255_255/0.07)]",
        "group-data-[sidebar-style=inset]/shell:not-data-mobile:bg-transparent group-data-[sidebar-style=inset]/shell:not-data-mobile:shadow-none",
        "group-data-[sidebar-style=floating]/shell:not-data-mobile:m-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:h-[calc(100svh-1rem)] group-data-[sidebar-style=floating]/shell:not-data-mobile:top-2 group-data-[sidebar-style=floating]/shell:not-data-mobile:rounded-[14px]",
        "group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-background group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.16)]",
        "dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:bg-card dark:group-data-[sidebar-style=floating]/shell:not-data-mobile:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-12px_rgb(0_0_0/0.7)]",
      )}
    >
      <SidebarHeader className="h-auto px-2 pt-2 pb-1">
        <WorkspaceSwitcher />
      </SidebarHeader>
      {isTwoColumn && (group ?? activeGroup) ? (
        <div className="flex min-h-0 flex-1 border-t border-border">
          <div className="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto border-e border-border py-2">
            {groups.map((entry) => (
              <Tooltip key={entry.label}>
                <TooltipTrigger render={<Button variant="ghost" size="icon" aria-label={t(entry.label)} aria-pressed={entry.label === (group ?? activeGroup)?.label} className="aria-pressed:bg-foreground/10" onClick={() => choose(entry.label)} />}>
                  <entry.icon {...icon} />
                </TooltipTrigger>
                <TooltipContent side={state.appearance.dir === "rtl" ? "left" : "right"}>{t(entry.label)}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <SidebarContent ref={navRef} className="min-h-0 scroll-py-2 pt-2">
            <SidebarGroup>
              <SidebarGroupLabel>{t((group ?? activeGroup).label)}</SidebarGroupLabel>
              <SidebarMenu>{(group ?? activeGroup).items.map((item) => <NavEntry key={item.to} item={item} />)}</SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </div>
      ) : (
        <SidebarContent ref={navRef} className={cn("min-h-0 gap-2 scroll-py-2 pt-2", isRail && "gap-1")}>
          {isRail ? (
            <SidebarMenu>
              {groups.map((group) => (
                <SidebarMenuItem key={group.label}><GroupMenu group={group} rail /></SidebarMenuItem>
              ))}
            </SidebarMenu>
          ) : groups.map((group) => (
            <NavigationGroup key={group.label} group={group} open={group.label === groupLabel} onOpenChange={(open) => choose(open ? group.label : undefined)} />
          ))}
        </SidebarContent>
      )}
      <SidebarFooter>
        <SidebarAccount />
      </SidebarFooter>
    </Sidebar>
  )
}

function NavigationGroup({ group, open, onOpenChange }: { group: NavGroup; open: boolean; onOpenChange(open: boolean): void }) {
  const t = useT()
  return (
    <SidebarGroup collapsible open={open} onOpenChange={onOpenChange}>
      <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>{group.items.map((item) => <NavEntry key={item.to} item={item} />)}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

function NavEntry({ item }: { item: NavLink }) {
  const { state } = useStore()
  const router = useRouter()
  const sidebar = useSidebar()
  const t = useT()
  const count = item.badge?.(state) ?? 0
  const badge = formatCount(count, state.appearance.language)
  const active = isActive(router.path, item.to)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<ButtonPart render={<a />} />}
        isActive={active} aria-current={active ? "page" : undefined}
        className="text-start"
        {...linkProps(router, item.to, () => { if (sidebar.isMobile) sidebar.setOpenMobile(false) })}
      >
        {item.icon && <item.icon {...icon} />}
        <SidebarLabel>{t(item.label)}</SidebarLabel>
        {count > 0 && <SidebarMenuBadge role="img" aria-label={badgeLabel(state, item, badge)}>{badge}</SidebarMenuBadge>}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function badgeLabel(state: State, item: NavLink, count: string) {
  return translate(state.appearance.language, item.to === "/support/tickets" ? "{count} open" : "{count} unread").replace("{count}", count)
}

function GroupMenu({ group, rail = false }: { group: NavGroup; rail?: boolean }) {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const active = group.items.some((item) => isActive(router.path, item.to))
  return (
    <Menu>
      <MenuTrigger
        aria-label={t(group.label)}
        render={rail ? <SidebarMenuButton isActive={active} /> : <Button variant="ghost" size="sm" className={cn("shrink-0", active && "bg-foreground/[0.06]")} />}
      >
        {rail ? <group.icon {...icon} /> : <>{t(group.label)} <ChevronDown {...icon} className="size-3 opacity-65" /></>}
      </MenuTrigger>
      <MenuContent align="start" side={rail ? (state.appearance.dir === "rtl" ? "left" : "right") : "bottom"} className="w-52 max-h-[min(65svh,440px)] overflow-y-auto">
        <MenuGroup>
          {rail && <MenuGroupLabel>{t(group.label)}</MenuGroupLabel>}
          {group.items.map((item) => {
            const count = item.badge?.(state) ?? 0
            const badge = formatCount(count, state.appearance.language)
            return (
              <MenuItem key={item.to} render={<a {...linkProps(router, item.to)} aria-current={isActive(router.path, item.to) ? "page" : undefined} />}>
                {item.icon && <item.icon {...icon} />}
                {t(item.label)}
                {count > 0 && <span role="img" aria-label={badgeLabel(state, item, badge)} className="ms-auto text-xs text-muted-foreground tabular-nums">{badge}</span>}
              </MenuItem>
            )
          })}
        </MenuGroup>
      </MenuContent>
    </Menu>
  )
}

function TopNavigation() {
  const groups = useNavigation()
  const t = useT()
  return (
    <nav data-fd-top-nav="" aria-label={t("Main navigation")} className="flex min-w-0 flex-wrap gap-1 border-y border-border bg-background px-[var(--fd-page-x)] py-1.5">
      {groups.map((group) => <GroupMenu key={group.label} group={group} />)}
    </nav>
  )
}

/* ------------------------------------------------------------------ the header */

function Header({ crumbs }: { crumbs: Crumb[] }) {
  const { state } = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()
  const sidebar = useSidebar()
  const t = useT()
  const horizontal = state.appearance.layout === "horizontal" && !sidebar.isMobile
  const { enabled: dockAsk } = useAsk()
  const viewport = useAskViewport()
  const viewportBottom = dockAsk && viewport.height ? `${viewport.top + viewport.height}px` : "100dvh"
  const header = React.useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const scroller = header.current?.closest("[data-fd-scroll]")
    const target = scroller ?? window
    const onScroll = () => setScrolled((scroller?.scrollTop ?? window.scrollY) > 10)
    onScroll()
    target.addEventListener("scroll", onScroll, { passive: true })
    return () => target.removeEventListener("scroll", onScroll)
  }, [dockAsk])

  return (
    <div ref={header} className="sticky top-0 z-20">
      <header
        data-scrolled={scrolled ? "" : undefined}
        className={cn(
          "flex h-14 shrink-0 items-center gap-2 px-[calc(var(--fd-page-x)-0.375rem)]",
          "transition-[background-color,box-shadow,backdrop-filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
          "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-t-[14px]",
          "data-scrolled:bg-[color-mix(in_oklab,var(--background)_82%,transparent)] data-scrolled:shadow-[0_1px_0_var(--border)] data-scrolled:backdrop-blur-md",
        )}
      >
        {horizontal ? (
          <Button variant="ghost" size="icon" aria-label={t("Toggle the sidebar")} aria-expanded={!sidebar.collapsed} onClick={sidebar.toggle}>
            <PanelTop {...icon} />
          </Button>
        ) : <SidebarTrigger aria-label={t("Toggle the sidebar")} render={<ButtonPart />} className="rtl:[&_svg]:-scale-x-100" />}
        <Separator orientation="vertical" className="mx-1 h-4 self-center" />
        <Breadcrumb aria-label={t("Breadcrumb")} className="min-w-0 flex-1">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem className="hidden min-w-0 sm:inline-flex">
              <BreadcrumbLink {...linkProps(router, "/")} className="truncate">
                {state.settings.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            {crumbs.map((crumb, i) => (
              <React.Fragment key={`${crumb.label}-${i}`}>
                <BreadcrumbSeparator className={cn(i === crumbs.length - 1 ? "hidden sm:inline-flex" : "hidden md:inline-flex", "rtl:[&_svg]:-scale-x-100")} />
                <BreadcrumbItem className={cn("min-w-0", i < crumbs.length - 1 && "hidden md:inline-flex")}>
                  {i === crumbs.length - 1 || !crumb.to ? (
                    <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink {...linkProps(router, crumb.to)} className="truncate">
                      {crumb.label}
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </React.Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            aria-label={t("Search and commands")}
            aria-keyshortcuts="Meta+K Control+K"
            onClick={() => setOpen("command", true)}
            className="hidden w-[13.5rem] justify-start gap-2 bg-muted/60 px-2.5 font-normal text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] hover:text-foreground md:inline-flex dark:bg-muted/50 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] lg:w-[15rem]"
          >
            <Search {...icon} />
            <span className="flex-1 text-start">{t("Search…")}</span>
            <KbdCombo keys={["mod", "k"]} />
          </Button>
          <Button variant="ghost" size="icon" aria-label={t("Search and commands")} onClick={() => setOpen("command", true)} className="md:hidden">
            <Search {...icon} />
          </Button>
          <Notifications />
          <ThemeMenu />
          <Button variant="ghost" size="icon" aria-label={t("Appearance settings")} onClick={() => setOpen("appearance", true)} className="hidden sm:inline-flex">
            <SlidersHorizontal {...icon} />
          </Button>
          <Separator orientation="vertical" className="mx-1.5 hidden h-4 self-center sm:block" />
          <HeaderAccount />
        </div>
      </header>
      {horizontal && !sidebar.collapsed && <TopNavigation />}
    </div>
  )
}

function ThemeMenu() {
  const { state, actions } = useStore()
  const t = useT()
  const theme = state.appearance.theme
  const Glyph = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor
  return (
    <Menu>
      <MenuTrigger aria-label={`${t("Theme")}: ${t(theme === "dark" ? "Dark" : theme === "light" ? "Light" : "System")}`} render={<Button variant="ghost" size="icon" className="hidden sm:inline-flex" />}>
        <Glyph {...icon} />
      </MenuTrigger>
      <MenuContent align="end" className="w-40">
        <MenuRadioGroup value={theme} onValueChange={(value) => actions.setAppearance({ theme: value as Appearance["theme"] })}>
          <MenuRadioItem value="light" label={t("Light")}>
            <Sun {...icon} className="text-muted-foreground" />
            {t("Light")}
          </MenuRadioItem>
          <MenuRadioItem value="dark" label={t("Dark")}>
            <Moon {...icon} className="text-muted-foreground" />
            {t("Dark")}
          </MenuRadioItem>
          <MenuRadioItem value="system" label={t("System")}>
            <Monitor {...icon} className="text-muted-foreground" />
            {t("System")}
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
