<script lang="ts">
  import { PanelTop, Search, SlidersHorizontal } from "@lucide/svelte"
  import { Button as ButtonPart } from "@ui-sdk/svelte/button"

  import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "$lib/components/keyframery/breadcrumb"
  import { Button } from "$lib/components/keyframery/button"
  import { KbdCombo } from "$lib/components/keyframery/kbd"
  import { Separator } from "$lib/components/keyframery/separator"
  import { SidebarTrigger, useSidebar } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { HeaderAccount } from "./account"
  import GroupMenu from "./group-menu.svelte"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { Notifications } from "./notifications"
  import { type Crumb, linkProps, useRouter } from "./router.svelte"
  import { navigation } from "./shell-nav"
  import { useShellState } from "./shell-state.svelte"
  import { useStore } from "./store.svelte"
  import ThemeMenu from "./theme-menu.svelte"

  let { crumbs }: { crumbs: Crumb[] } = $props()
  const store = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()
  const sidebar = useSidebar()
  const t = useT()
  let horizontal = $derived(store.state.appearance.layout === "horizontal" && !sidebar.isMobile)
  let groups = $derived(navigation(router))
  let scrolled = $state(false)
  let header = $state<HTMLDivElement>()

  $effect(() => {
    const scroller = router.pageScroller ?? header?.closest("[data-fd-scroll]")
    const target = scroller ?? window
    const onScroll = () => (scrolled = (scroller?.scrollTop ?? window.scrollY) > 10)
    onScroll()
    target.addEventListener("scroll", onScroll, { passive: true })
    return () => target.removeEventListener("scroll", onScroll)
  })
</script>

<div bind:this={header} class="sticky top-0 z-20">
  <header
    data-scrolled={scrolled ? "" : undefined}
    class={cn(
      "flex h-14 shrink-0 items-center gap-2 px-[calc(var(--fd-page-x)-0.375rem)]",
      "transition-[background-color,box-shadow,backdrop-filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
      "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-t-[14px]",
      "data-scrolled:bg-[color-mix(in_oklab,var(--background)_82%,transparent)] data-scrolled:shadow-[0_1px_0_var(--border)] data-scrolled:backdrop-blur-md",
    )}
  >
    {#if horizontal}
      <Button variant="ghost" size="icon" aria-label={t("Toggle the sidebar")} aria-expanded={!sidebar.collapsed} onclick={sidebar.toggle}>
        <PanelTop {...icon} />
      </Button>
    {:else}
      <SidebarTrigger aria-label={t("Toggle the sidebar")} class="rtl:[&_svg]:-scale-x-100">
        {#snippet render({ props, state, children })}
          <ButtonPart {...props}>{@render children?.(state)}</ButtonPart>
        {/snippet}
      </SidebarTrigger>
    {/if}
    <Separator orientation="vertical" class="mx-1 h-4 self-center" />
    <Breadcrumb aria-label={t("Breadcrumb")} class="min-w-0 flex-1">
      <BreadcrumbList class="flex-nowrap">
        <BreadcrumbItem class="hidden min-w-0 sm:inline-flex">
          <BreadcrumbLink {...linkProps(router, "/")} class="truncate">
            {store.state.settings.name}
          </BreadcrumbLink>
        </BreadcrumbItem>
        {#each crumbs as crumb, i (`${crumb.label}-${i}`)}
          <BreadcrumbSeparator class={cn(i === crumbs.length - 1 ? "hidden sm:inline-flex" : "hidden md:inline-flex", "rtl:[&_svg]:-scale-x-100")} />
          <BreadcrumbItem class={cn("min-w-0", i < crumbs.length - 1 && "hidden md:inline-flex")}>
            {#if i === crumbs.length - 1 || !crumb.to}
              <BreadcrumbPage class="truncate">{crumb.label}</BreadcrumbPage>
            {:else}
              <BreadcrumbLink {...linkProps(router, crumb.to)} class="truncate">
                {crumb.label}
              </BreadcrumbLink>
            {/if}
          </BreadcrumbItem>
        {/each}
      </BreadcrumbList>
    </Breadcrumb>
    <div class="flex shrink-0 items-center gap-1">
      <Button
        variant="ghost"
        aria-label={t("Search and commands")}
        aria-keyshortcuts="Meta+K Control+K"
        onclick={() => setOpen("command", true)}
        class="hidden w-[13.5rem] justify-start gap-2 bg-muted/60 px-2.5 font-normal text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] hover:text-foreground md:inline-flex dark:bg-muted/50 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] lg:w-[15rem]"
      >
        <Search {...icon} />
        <span class="flex-1 text-start">{t("Search…")}</span>
        <KbdCombo keys={["mod", "k"]} />
      </Button>
      <Button variant="ghost" size="icon" aria-label={t("Search and commands")} onclick={() => setOpen("command", true)} class="md:hidden">
        <Search {...icon} />
      </Button>
      <Notifications />
      <ThemeMenu />
      <Button variant="ghost" size="icon" aria-label={t("Appearance settings")} onclick={() => setOpen("appearance", true)} class="hidden sm:inline-flex">
        <SlidersHorizontal {...icon} />
      </Button>
      <Separator orientation="vertical" class="mx-1.5 hidden h-4 self-center sm:block" />
      <HeaderAccount />
    </div>
  </header>
  {#if horizontal && !sidebar.collapsed}
    <nav data-fd-top-nav="" aria-label={t("Main navigation")} class="flex min-w-0 flex-wrap gap-1 border-y border-border bg-background px-[var(--fd-page-x)] py-1.5">
      {#each groups as group (group.label)}
        <GroupMenu {group} />
      {/each}
    </nav>
  {/if}
</div>
