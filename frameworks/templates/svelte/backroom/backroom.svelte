<script lang="ts">
  import { onDestroy, untrack } from "svelte"
  import { MotionStyle } from "$lib/components/keyframery/motion-style"
  import { ToastRegion } from "$lib/components/keyframery/toast"
  import { startAgent, stopAgent } from "./agent"
  import { backroomMotion, useApplyAppearance } from "./appearance"
  import { ErrorPage } from "./errors"
  import PageFailure from "./page-failure.svelte"
  import { provideRouter, titleOf, type WriteHistory } from "./router.svelte"
  import { routes } from "./routes"
  import { Shell } from "./shell"
  import { me, provideStore, toaster } from "./store.svelte"

  let { basePath = "/admin", initialPath, writeHistory }: {
    basePath?: string
    initialPath?: string
    writeHistory?: WriteHistory
  } = $props()

  if (startAgent()) onDestroy(stopAgent)
  const store = provideStore()
  // A mount owns its base address and initial server URL for its lifetime.
  const router = untrack(() => provideRouter(basePath, routes, initialPath, writeHistory))
  useApplyAppearance(() => store.state.appearance)

  let match = $derived(router.match)
  let route = $derived(match?.route)
  let context = $derived({ params: match?.params ?? {}, query: router.query })
  let bare = $derived(route?.layout === "bare")
  let signedOut = $derived((route?.auth ?? !bare) && !me(store.state))
  let title = $derived(signedOut ? "Signed out" : route ? titleOf(route, context) : "Page not found")
  let crumbs = $derived(route?.crumbs?.(context) ?? [{ label: title }])
  let view = $derived(route?.render(context))

  $effect(() => {
    const { path, visits } = router
    if (!path || visits === 0) return
    const marked = document.querySelector<HTMLElement>("[data-page-autofocus]")
    const field = marked?.matches("input, textarea") ? marked : marked?.querySelector<HTMLElement>("input, textarea")
    const target = field ?? document.querySelector<HTMLElement>("[data-page-heading]")
    target?.focus({ preventScroll: true })
  })
</script>

<svelte:head><title>{title} · {store.state.settings.name}</title></svelte:head>

{#snippet page()}
  {#if view}
    {#key view.key}
      <view.component {...view.props} />
    {/key}
  {:else}
    <ErrorPage code="404" />
  {/if}
{/snippet}

<div data-backroom="" class="min-h-svh bg-background [font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif)] text-foreground antialiased">
  <MotionStyle preference={backroomMotion} />
  {#if signedOut}
    <ErrorPage code="401" standalone />
  {:else if bare}
    {@render page()}
  {:else}
    <Shell {crumbs}>
      <svelte:boundary onerror={(error) => console.error("Backroom page error:", error)}>
        {@render page()}
        {#snippet failed(_error, reset)}
          <PageFailure path={() => router.path} {reset} />
        {/snippet}
      </svelte:boundary>
    </Shell>
  {/if}
  <ToastRegion {toaster} />
</div>

<style>
  @layer base {
    :global(:where(body:has([data-backroom]))) {
      font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif);
    }
  }
</style>
