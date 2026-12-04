<script lang="ts">
  import { Monitor, Moon, Search, SlidersHorizontal, Sun } from "@lucide/svelte"
  import { onMount } from "svelte"

  import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "$lib/components/keyframery/breadcrumb"
  import { Button } from "$lib/components/keyframery/button"
  import { KbdCombo } from "$lib/components/keyframery/kbd"
  import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Separator } from "$lib/components/keyframery/separator"
  import { SidebarTrigger } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { HeaderAccount } from "./account"
  import { icon } from "./kit"
  import { Notifications } from "./notifications"
  import { type Crumb, linkProps, useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { type Appearance, useStore } from "./store.svelte"

  let { crumbs }: { crumbs: Crumb[] } = $props()
  const store = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()

  let theme = $derived(store.state.appearance.theme)
  let Glyph = $derived(theme === "dark" ? Moon : theme === "light" ? Sun : Monitor)
  let scrolled = $state(false)

  onMount(() => {
    const onScroll = () => (scrolled = window.scrollY > 10)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  })
</script>

<header
  data-scrolled={scrolled ? "" : undefined}
  class={cn(
    "sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 px-[calc(var(--br-page-x)-0.375rem)]",
    "transition-[background-color,box-shadow,backdrop-filter] duration-[calc(200ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
    "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-t-[14px]",
    "data-scrolled:bg-[color-mix(in_oklab,var(--background)_82%,transparent)] data-scrolled:shadow-[0_1px_0_var(--border)] data-scrolled:backdrop-blur-md",
  )}
>
  <SidebarTrigger class="rtl:[&_svg]:-scale-x-100" />
  <Separator orientation="vertical" class="mx-1 h-4 self-center" />
  <Breadcrumb class="min-w-0 flex-1">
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
      aria-label="Search and commands"
      aria-keyshortcuts="Meta+K Control+K"
      onclick={() => setOpen("command", true)}
      class="hidden w-[13.5rem] justify-start gap-2 bg-muted/60 px-2.5 font-normal text-muted-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)] hover:text-foreground md:inline-flex dark:bg-muted/50 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] lg:w-[15rem]"
    >
      <Search {...icon} />
      <span class="flex-1 text-start">Search…</span>
      <KbdCombo keys={["mod", "k"]} />
    </Button>
    <Button variant="ghost" size="icon" aria-label="Search and commands" onclick={() => setOpen("command", true)} class="md:hidden">
      <Search {...icon} />
    </Button>
    <Notifications />
    <Menu>
      <MenuTrigger aria-label={`Theme: ${theme}`}>
        {#snippet render({ props })}
          <Button {...props} variant="ghost" size="icon" class={cn("hidden sm:inline-flex", typeof props.class === "string" && props.class)}>
            <Glyph {...icon} />
          </Button>
        {/snippet}
      </MenuTrigger>
      <MenuContent align="end" class="w-40">
        <MenuRadioGroup value={theme} onValueChange={(value) => store.actions.setAppearance({ theme: value as Appearance["theme"] })}>
          <MenuRadioItem value="light" label="Light">
            <Sun {...icon} class="text-muted-foreground" />
            Light
          </MenuRadioItem>
          <MenuRadioItem value="dark" label="Dark">
            <Moon {...icon} class="text-muted-foreground" />
            Dark
          </MenuRadioItem>
          <MenuRadioItem value="system" label="System">
            <Monitor {...icon} class="text-muted-foreground" />
            System
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
    <Button variant="ghost" size="icon" aria-label="Appearance settings" onclick={() => setOpen("appearance", true)} class="hidden sm:inline-flex">
      <SlidersHorizontal {...icon} />
    </Button>
    <Separator orientation="vertical" class="mx-1.5 hidden h-4 self-center sm:block" />
    <HeaderAccount />
  </div>
</header>
