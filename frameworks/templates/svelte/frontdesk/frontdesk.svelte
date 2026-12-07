<script lang="ts">
  /* Mount on one catch-all route and pass the base and the address inside the admin.
     The History API then owns every Frontdesk address under that base. */
  import { onDestroy, untrack } from "svelte"

  import { Direction } from "$lib/components/keyframery/direction"
  import { Toast, ToastAction, ToastClose, ToastDescription, ToastIcon, ToastRegion, ToastTitle } from "$lib/components/keyframery/toast"

  import { startAgent, stopAgent } from "./agent"
  import { useApplyAppearance, useRememberAppearance } from "./appearance"
  import AskSlot from "./ask-slot.svelte"
  import { LockScreenPage, SignedOutPage } from "./auth"
  import { ErrorPage } from "./errors"
  import { provideLanguageOverride, translate } from "./i18n"
  import PageEffects from "./page-effects.svelte"
  import PageFailure from "./page-failure.svelte"
  import { provideRouter, titleOf, type RouteDef, type WriteHistory } from "./router.svelte"
  import { routes } from "./routes"
  import { frontdeskLanguage, frontdeskPageTitle, frontdeskSeo, serializeFrontdeskJsonLd } from "./seo"
  import Shell from "./shell.svelte"
  import { can, me, provideStore, toaster, type Appearance } from "./store.svelte"

  let { basePath = "/admin", initialPath, askEndpoint = "/api/ask", siteUrl, writeHistory, readAgentEntry }: {
    basePath?: string
    initialPath?: string
    askEndpoint?: string | null
    siteUrl?: string
    /** SvelteKit hosts pass a shallow-routing writer so their own history stays in step. */
    writeHistory?: WriteHistory
    /** Read the agent marker from a host's page state when it wraps native history. */
    readAgentEntry?: () => boolean
  } = $props()

  const isPublic = (path: string) => path === "/front" || path.startsWith("/front/")
  function addressLanguage(path: string, query: URLSearchParams): Appearance["language"] | null {
    const locale = query.get("lang")
    return !isPublic(path) && (locale === "en" || locale === "es" || locale === "ar") && frontdeskPageTitle(path) ? locale : null
  }

  if (startAgent()) onDestroy(stopAgent)
  const store = untrack(() => {
    const [path, query] = (initialPath ?? "").split("?", 2)
    return provideStore(addressLanguage(path || "/", new URLSearchParams(query)))
  })
  const allowRoute = (route: RouteDef) => !route.permission || can(store.state, route.permission)
  // A mount owns its base address and initial server URL for its lifetime.
  const router = untrack(() => provideRouter(basePath, routes, initialPath, allowRoute, writeHistory, readAgentEntry))

  let route = $derived(router.match?.route)
  let publicPage = $derived(isPublic(router.path))
  let language = $derived(publicPage ? frontdeskLanguage(router.query.get("lang")) : store.state.appearance.language)
  let dir = $derived<Appearance["dir"]>(publicPage ? language === "ar" ? "rtl" : "ltr" : store.state.appearance.dir)
  // An app page opened with ?lang= shows that language for this visit only; the saved preference is left alone.
  let visitLanguage = $derived(addressLanguage(router.path, router.query))
  useApplyAppearance(() => ({ ...store.state.appearance, language, dir }))
  useRememberAppearance(() => visitLanguage)
  provideLanguageOverride(() => publicPage ? language : null)

  let ctx = $derived({ params: router.match?.params ?? {}, query: router.query })
  let bare = $derived(route?.layout === "bare")
  let needsAuth = $derived(route ? route.auth ?? !bare : true)
  let signedOut = $derived(needsAuth && !me(store.state))
  let locked = $derived(needsAuth && !!store.state.session?.locked)
  let denied = $derived(!!route?.permission && !can(store.state, route.permission))
  let publicError = $derived(!me(store.state) && (router.path === "/errors/403" ? "403" as const : router.path === "/errors/404" ? "404" as const : null))
  let title = $derived(translate(language, signedOut ? "Signed out" : locked ? "Lock screen" : denied ? "Error 403" : route ? titleOf(route, ctx) : "Page not found"))
  let crumbs = $derived((route?.crumbs?.(ctx) ?? [{ label: title }]).map((crumb) => ({ ...crumb, label: translate(language, crumb.label) })))
  let seoPath = $derived(signedOut ? "/signed-out" : locked ? "/lock-screen" : denied ? "/errors/403" : router.path)
  let seo = $derived(siteUrl && !route?.deferred ? frontdeskSeo(seoPath, { siteUrl, basePath: router.basePath, lang: language }) : null)
  let documentTitle = $derived(frontdeskPageTitle(seoPath, language))
  let view = $derived(route?.render(ctx))
  let jsonLd = $derived(seo?.jsonLd.map((block) => `<script type="application/ld+json">${serializeFrontdeskJsonLd(block)}</${"script"}>`).join("") ?? "")

  /* Accent also reaches popup portals on body. The attribute is restored when Frontdesk unmounts. */
  const appearanceStyles = `
@layer base {
  :where(body:has([data-frontdesk])) { font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif) }
}
html[data-fd-accent="teal"], [data-accent-swatch="teal"] { --fd-swatch: oklch(.56 .11 177); --fd-accent: oklch(.67 .13 171) }
html[data-fd-accent="blue"], [data-accent-swatch="blue"] { --fd-swatch: oklch(.56 .19 263); --fd-accent: oklch(.66 .17 263) }
html[data-fd-accent="green"], [data-accent-swatch="green"] { --fd-swatch: oklch(.53 .13 145); --fd-accent: oklch(.69 .14 145) }
html[data-fd-accent="amber"], [data-accent-swatch="amber"] { --fd-swatch: oklch(.61 .13 68); --fd-accent: oklch(.73 .14 70) }
html[data-fd-accent="rose"], [data-accent-swatch="rose"] { --fd-swatch: oklch(.56 .16 16); --fd-accent: oklch(.69 .15 16) }
html[data-fd-accent="slate"], [data-accent-swatch="slate"] { --fd-swatch: oklch(.53 .055 247); --fd-accent: oklch(.71 .055 247) }
html[data-fd-accent] { --chart-1: var(--fd-swatch); --ring: var(--fd-swatch) }
html.dark[data-fd-accent] { --chart-1: var(--fd-accent); --ring: var(--fd-accent) }

[data-frontdesk] [data-skin="semi-dark"] :is([data-slot="sidebar"], [data-fd-top-nav]) {
  --foreground: oklch(.96 0 0);
  --muted-foreground: oklch(.76 0 0);
  --background: oklch(.24 0 0);
  --border: oklch(.33 0 0);
  --sidebar-ink: var(--foreground);
  --sidebar-key: oklch(.34 0 0);
  background: var(--background);
  color: var(--foreground);
}
[data-frontdesk] [data-cards="shadowed"] [data-slot="card"] {
  box-shadow: 0 2px 6px -2px rgb(0 0 0 / .16), 0 11px 24px -10px rgb(0 0 0 / .14);
}
.dark [data-frontdesk] [data-cards="shadowed"] [data-slot="card"] {
  box-shadow: 0 0 0 1px rgb(255 255 255 / .06), 0 11px 24px -10px rgb(0 0 0 / .65);
}
`
  const styleTag = `<style data-fd-appearance="">${appearanceStyles}</${"style"}>`
</script>

<svelte:head>
  <title>{documentTitle ?? `${title} · ${store.state.settings.name}`}</title>
  {#if seo}
    <meta name="description" content={seo.description} />
    <link rel="canonical" href={seo.canonical} />
    {#each Object.entries(seo.alternates) as [locale, href] (locale)}
      <link rel="alternate" hreflang={locale} {href} />
    {/each}
    <meta property="og:title" content={seo.openGraph.title} />
    <meta property="og:description" content={seo.openGraph.description} />
    <meta property="og:url" content={seo.openGraph.url} />
    <meta property="og:site_name" content={seo.openGraph.siteName} />
    <meta property="og:locale" content={seo.openGraph.locale} />
    {#each seo.openGraph.alternateLocale as locale (locale)}
      <meta property="og:locale:alternate" content={locale} />
    {/each}
    <meta property="og:type" content={seo.openGraph.type} />
  {/if}
  <meta name="robots" content={seo?.robots ?? "noindex, nofollow"} />
  {@html styleTag}
  {@html jsonLd}
</svelte:head>

{#snippet routePage()}
  {#if view}
    {#key view.key}
      <view.component {...view.props} />
    {/key}
  {/if}
{/snippet}

{#snippet page()}
  {#if publicError}
    <ErrorPage code={publicError} standalone />
  {:else if signedOut}
    <SignedOutPage />
  {:else if locked}
    <LockScreenPage />
  {:else if bare}
    {#if denied}<ErrorPage code="403" standalone />{:else}{@render routePage()}{/if}
  {:else}
    <Shell {crumbs}>
      <svelte:boundary onerror={(error) => console.error("Frontdesk page error:", error)}>
        {#if denied}<ErrorPage code="403" />{:else if view}{@render routePage()}{:else}<ErrorPage code="404" />{/if}
        {#snippet failed(_error, reset)}
          <PageFailure path={() => router.path} {reset} />
        {/snippet}
      </svelte:boundary>
    </Shell>
  {/if}
{/snippet}

<Direction {dir} onDirChange={(next: Appearance["dir"]) => store.actions.setAppearance({ dir: next })} data-frontdesk="" lang={language} class="min-h-svh bg-background [font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif)] text-foreground antialiased">
  <PageEffects {title} workspaceName={store.state.settings.name} {documentTitle} />
  <AskSlot endpoint={publicPage ? null : askEndpoint}>
    <svelte:boundary onerror={(error) => console.error("Frontdesk page error:", error)}>
      {@render page()}
      {#snippet failed(_error, reset)}
        <PageFailure path={() => router.path} {reset} />
      {/snippet}
    </svelte:boundary>
  </AskSlot>
  <ToastRegion {toaster} side="bottom" aria-label={translate(language, "Notifications")} class="max-w-[calc(100vw-24px)] left-3! right-auto! rtl:right-3! rtl:left-auto! max-sm:bottom-[72px]!">
    {#snippet children(item)}
      <Toast>
        <ToastIcon type={item.type} />
        <div class="flex min-w-0 flex-1 flex-col gap-1 py-0.5"><ToastTitle /><ToastDescription /></div>
        {#if item.action}<ToastAction />{/if}
        {#if item.dismissible !== false}<ToastClose aria-label={translate(language, "Dismiss")} />{/if}
      </Toast>
    {/snippet}
  </ToastRegion>
</Direction>
