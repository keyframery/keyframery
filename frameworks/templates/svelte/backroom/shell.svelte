<script lang="ts">
  /* The frame for signed-in pages: navigation, header, panels and page. */

  import { onMount, type Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Direction } from "$lib/components/keyframery/direction"
  import { SidebarInset, SidebarProvider } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { type Crumb, useRouter } from "./router.svelte"
  import { provideShellState } from "./shell-state.svelte"
  import ShellHeader from "./shell-header.svelte"
  import ShellPanels from "./shell-panels.svelte"
  import ShellSidebar from "./shell-sidebar.svelte"
  import { useStore, type Appearance } from "./store.svelte"

  let { crumbs, children }: { crumbs: Crumb[]; children: Snippet } = $props()
  const store = useStore()
  const shell = provideShellState()
  const router = useRouter()
  let a = $derived(store.state.appearance)

  /* A rail by default between tablet and laptop widths, a column above. */
  let collapsed = $state(false)
  onMount(() => {
    const query = window.matchMedia("(min-width: 768px) and (max-width: 1099px)")
    const follow = () => (collapsed = query.matches)
    follow()
    query.addEventListener("change", follow)
    return () => query.removeEventListener("change", follow)
  })

  /* Spacing that density changes. Pages read these too. */
  function densityVars(appearance: Appearance) {
    const compact = appearance.density === "compact"
    return [
      `--br-page-x:${compact ? "1rem" : "clamp(1rem, 3vw, 2rem)"}`,
      `--br-page-top:${compact ? "1rem" : "1.75rem"}`,
      `--br-gap:${compact ? "0.75rem" : "1rem"}`,
      `--br-section:${compact ? "1.25rem" : "1.75rem"}`,
      `--br-row-tall:${compact ? "3rem" : "3.5rem"}`,
      `--sidebar-height:${compact ? "1.75rem" : "2rem"}`,
      "--sidebar-width:16rem",
      "--sidebar-width-collapsed:3.5rem",
      "--sidebar-width-mobile:18rem",
      `--stat-padding:${compact ? "1rem" : "1.25rem"}`,
      `--stat-value-size:${compact ? "24px" : "28px"}`,
      `--card-padding:${compact ? "1rem" : "1.25rem"}`,
    ].join(";")
  }
</script>

<Direction dir={a.dir} onDirChange={(dir: Appearance["dir"]) => store.actions.setAppearance({ dir })} class="min-h-svh">
  <SidebarProvider
    bind:collapsed
    mobileBreakpoint={768}
    data-sidebar-style={a.sidebar}
    data-density={a.density}
    style={densityVars(a)}
    class={cn(
      "group/shell min-h-svh w-full text-foreground",
      "bg-background data-[sidebar-style=inset]:not-data-mobile:bg-[color-mix(in_oklab,var(--muted)_55%,var(--background))] dark:data-[sidebar-style=inset]:not-data-mobile:bg-card",
    )}
  >
    <Button size="sm" class="pointer-events-none fixed top-2 start-2 z-[60] opacity-0 focus-visible:pointer-events-auto focus-visible:opacity-100">
      Skip to content
      {#snippet render({ props, children, state })}
        <a {...props} href="#content">{@render children?.(state)}</a>
      {/snippet}
    </Button>
    <ShellSidebar />
    <SidebarInset
      class={cn(
        "flex min-h-svh flex-col",
        "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:my-2 group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:me-2 group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:min-h-[calc(100svh-1rem)]",
        "group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:rounded-[14px] group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] dark:group-data-[sidebar-style=inset]/shell:group-not-data-mobile/shell:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
      )}
    >
      <ShellHeader {crumbs} />
      <main id="content" tabindex="-1" class="mx-auto w-full max-w-[1280px] flex-1 px-[var(--br-page-x)] pt-[var(--br-page-top)] pb-16 outline-none">
        {#key shell.replay}
          {@render children()}
        {/key}
      </main>
      {#snippet render({ props, children, state })}
        <div {...props}>{@render children?.(state)}</div>
      {/snippet}
    </SidebarInset>
    <ShellPanels />
  </SidebarProvider>
</Direction>

{#if router.visits}
  {#key router.visits}
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-[var(--chart-1)] opacity-0 animate-[br-progress_calc(620ms*var(--kf-speed,1))_var(--ease-house)_forwards] rtl:origin-right motion-reduce:hidden"
    ></div>
  {/key}
{/if}

<style>
  :global {
    @keyframes br-progress {
      0% { scale: 0 1; opacity: 1 }
      70% { scale: .92 1; opacity: 1 }
      100% { scale: 1 1; opacity: 0 }
    }
  }
</style>
