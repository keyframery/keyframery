<script lang="ts">
  /* The frame every signed-in page sits in: the sidebar (a column, an icon rail, or a sheet on a
     phone), the sticky header, the skip link, the progress line on navigation, and the panels the
     header opens. Pages render inside <main>.

     Sidebar styles: "inset" sets the page on a raised sheet beside the sidebar, "floating" lifts the
     sidebar off the page, "plain" is a column with a hairline. Density "compact" tightens the page
     and the sidebar through CSS variables (--fd-*), so pages that use them follow. */
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { SidebarInset, SidebarProvider } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { useAsk } from "./ask.svelte"
  import { askSafeBottom, useAskViewport } from "./ask-viewport.svelte"
  import { useT } from "./i18n"
  import { type Crumb, useRouter } from "./router.svelte"
  import { provideShellState } from "./shell-state.svelte"
  import ShellHeader from "./shell-header.svelte"
  import ShellPanels from "./shell-panels.svelte"
  import ShellSidebar from "./shell-sidebar.svelte"
  import { type Appearance, useStore } from "./store.svelte"

  let { crumbs, children }: { crumbs: Crumb[]; children: Snippet } = $props()
  const store = useStore()
  const shell = provideShellState()
  const router = useRouter()
  const t = useT()
  const ask = useAsk()
  const viewport = useAskViewport()
  let dockAsk = $derived(ask.enabled)
  let viewportBottom = $derived(dockAsk && viewport.height ? `${viewport.top + viewport.height}px` : "100dvh")
  let scroller = $state<HTMLDivElement>()
  $effect(() => {
    router.pageScroller = dockAsk ? scroller : undefined
    return () => { router.pageScroller = undefined }
  })
  let a = $derived(store.state.appearance)
  let layout = $derived(a.layout)

  /* A rail by default between tablet and laptop widths; a column above. Nothing is remembered. */
  let collapsed = $state(store.state.appearance.layout === "compact")
  $effect(() => {
    const currentLayout = layout
    const query = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
    const follow = () => (collapsed = currentLayout === "compact" || (currentLayout !== "horizontal" && query.matches))
    follow()
    query.addEventListener("change", follow)
    return () => query.removeEventListener("change", follow)
  })

  /* Spacing that density changes. Pages read these too. */
  function densityVars(appearance: Appearance) {
    const compact = appearance.density === "compact"
    return [
      `--fd-content-width:${appearance.width === "boxed" ? "1040px" : "100%"}`,
      `--fd-page-x:${compact ? "1rem" : "clamp(1rem, 3vw, 2rem)"}`,
      `--fd-page-top:${compact ? "1rem" : "1.75rem"}`,
      `--fd-gap:${compact ? "0.75rem" : "1rem"}`,
      `--fd-section:${compact ? "1.25rem" : "1.75rem"}`,
      /* A table row that holds a photo or two lines of text. One-line rows keep the table's own height. */
      `--fd-row-tall:${compact ? "3rem" : "3.5rem"}`,
      `--sidebar-height:${compact ? "1.75rem" : "2rem"}`,
      `--sidebar-width:${appearance.layout === "two-column" ? "18rem" : "16rem"}`,
      "--sidebar-width-collapsed:3.5rem",
      "--sidebar-width-mobile:18rem",
      `--stat-padding:${compact ? "1rem" : "1.25rem"}`,
      `--stat-value-size:${compact ? "24px" : "28px"}`,
      `--card-padding:${compact ? "1rem" : "1.25rem"}`,
      `--fd-viewport-bottom:${viewportBottom}`,
      `--fd-ask-dock:${dockAsk ? `calc(3.75rem + ${askSafeBottom})` : "0px"}`,
    ].join(";")
  }

  function skip(event: MouseEvent) {
    const main = document.getElementById("content")
    if (!main) return
    event.preventDefault()
    main.focus()
  }
</script>

<SidebarProvider
  bind:collapsed
  mobileBreakpoint={768}
  data-sidebar-style={a.layout === "horizontal" ? "plain" : a.sidebar}
  data-layout={a.layout}
  data-skin={a.skin}
  data-cards={a.cards}
  data-density={a.density}
  style={densityVars(a)}
  class={cn(
    "group/shell min-h-svh w-full text-foreground",
    /* Inset: the sidebar sits on the shell's tone and the page is a raised sheet. */
    "bg-background md:data-[sidebar-style=inset]:not-data-mobile:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))] md:dark:data-[sidebar-style=inset]:not-data-mobile:bg-card",
  )}
>
  <Button size="sm" onclick={skip} class="pointer-events-none fixed top-2 start-2 z-[60] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100">
    {t("Skip to content")}
    {#snippet render({ props, children, state })}
      <a {...props} href="#content">{@render children?.(state)}</a>
    {/snippet}
  </Button>
  <ShellSidebar />
  <SidebarInset
    data-fd-scroll={dockAsk ? "" : undefined}
    class={cn(
      "flex min-h-svh min-w-0 flex-col",
      dockAsk && "h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock))] min-h-0! overflow-y-auto overscroll-contain scroll-pt-16 scroll-pb-4 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:h-[calc(var(--fd-viewport-bottom)-var(--fd-ask-dock)-0.5rem)]",
      "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:my-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:me-2 md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:min-h-[calc(100svh-1rem)]",
      "md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-[14px] md:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] md:dark:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
    )}
  >
    <ShellHeader {crumbs} />
    <div class="flex min-w-0 flex-1">
      <main id="content" tabindex="-1" class="mx-auto w-full min-w-0 max-w-[var(--fd-content-width)] flex-1 px-[var(--fd-page-x)] pt-[var(--fd-page-top)] pb-5 outline-none">
        <!-- The page, mounted afresh when the motion style or speed changed, so its numbers count up and its
             charts grow again in the new style. Page state that matters lives in the address or the store. -->
        {#key shell.replay}
          {@render children()}
        {/key}
      </main>
    </div>
    {#snippet render({ props, children, state })}
      <div bind:this={scroller} {...props}>{@render children?.(state)}</div>
    {/snippet}
  </SidebarInset>
  <ShellPanels />
</SidebarProvider>

<!-- A thin line across the top that runs on every navigation. -->
{#if router.visits}
  {#key router.visits}
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-[var(--chart-1)] opacity-0 animate-[fd-progress_calc(620ms*var(--kf-speed,1))_var(--ease-house)_forwards] rtl:origin-right motion-reduce:hidden"
    ></div>
  {/key}
{/if}

<style>
  :global {
    @keyframes fd-progress {
      0% { scale: 0 1; opacity: 1 }
      70% { scale: .92 1; opacity: 1 }
      100% { scale: 1 1; opacity: 0 }
    }
  }
</style>
