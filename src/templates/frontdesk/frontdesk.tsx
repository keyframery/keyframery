"use client"

/* Mount on one catch-all route and pass the base and the address inside the admin.
   The History API then owns every Frontdesk address under that base. */

import * as React from "react"

import { Direction } from "@/components/ui/direction"
import { Toast, ToastAction, ToastClose, ToastDescription, ToastIcon, ToastRegion, ToastTitle } from "@/components/ui/toast"

import { startAgent } from "./agent"
import { useApplyAppearance, useRememberAppearance } from "./appearance"
import { AskSlot } from "./ask-slot"
import { LockScreenPage, SignedOutPage } from "./auth"
import { ErrorPage, PageErrorBoundary } from "./errors"
import { LanguageOverride, translate } from "./i18n"
import { PageEffects, RouterProvider, titleOf, useRouter, type RouteDef } from "./router"
import { routes } from "./routes"
import { frontdeskLanguage, frontdeskPageTitle, frontdeskSeo, serializeFrontdeskJsonLd } from "./seo"
import { Shell } from "./shell"
import { can, me, StoreProvider, toaster, useStore } from "./store"

export function Frontdesk({ basePath = "/admin", initialPath, askEndpoint = "/api/ask", siteUrl }: {
  basePath?: string
  initialPath?: string
  askEndpoint?: string | null
  siteUrl?: string
}) {
  if (typeof window !== "undefined") startAgent()
  return (
    <StoreProvider>
      <FrontdeskRouter basePath={basePath} initialPath={initialPath} askEndpoint={askEndpoint} siteUrl={siteUrl} />
    </StoreProvider>
  )
}

function FrontdeskRouter({ basePath, initialPath, askEndpoint, siteUrl }: { basePath: string; initialPath?: string; askEndpoint: string | null; siteUrl?: string }) {
  const { state } = useStore()
  const allowRoute = React.useCallback((route: RouteDef) => !route.permission || can(state, route.permission), [state])
  return (
    <RouterProvider basePath={basePath} routes={routes} initialPath={initialPath} allowRoute={allowRoute}>
      <App askEndpoint={askEndpoint} siteUrl={siteUrl} />
    </RouterProvider>
  )
}

function App({ askEndpoint, siteUrl }: { askEndpoint: string | null; siteUrl?: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const route = router.match?.route
  const publicPage = router.path === "/front" || router.path.startsWith("/front/")
  const language = publicPage ? frontdeskLanguage(router.query.get("lang")) : state.appearance.language
  const dir = publicPage ? language === "ar" ? "rtl" : "ltr" : state.appearance.dir
  // An app page opened with ?lang= shows that language for this visit only; the saved preference is left alone.
  const queryLanguage = router.query.get("lang")
  const visitLanguage = !publicPage && (queryLanguage === "en" || queryLanguage === "es" || queryLanguage === "ar") && frontdeskPageTitle(router.path) ? queryLanguage : null
  useApplyAppearance({ ...state.appearance, language, dir })
  useRememberAppearance(visitLanguage)
  const ctx = { params: router.match?.params ?? {}, query: router.query }
  const bare = route?.layout === "bare"
  const needsAuth = route ? route.auth ?? !bare : true
  const signedOut = needsAuth && !me(state)
  const locked = needsAuth && state.session?.locked
  const denied = route?.permission && !can(state, route.permission)
  const publicError = !me(state) && (router.path === "/errors/403" ? "403" : router.path === "/errors/404" ? "404" : null)
  const title = translate(language, signedOut ? "Signed out" : locked ? "Lock screen" : denied ? "Error 403" : route ? titleOf(route, ctx) : "Page not found")
  const crumbs = (route?.crumbs?.(ctx) ?? [{ label: title }]).map((crumb) => ({ ...crumb, label: translate(language, crumb.label) }))
  const seoPath = signedOut ? "/signed-out" : locked ? "/lock-screen" : denied ? "/errors/403" : router.path
  const seo = siteUrl ? frontdeskSeo(seoPath, { siteUrl, basePath: router.basePath, lang: language }) : null

  let page: React.ReactNode
  if (publicError) page = <ErrorPage code={publicError} standalone />
  else if (signedOut) page = <SignedOutPage />
  else if (locked) page = <LockScreenPage />
  else if (bare) page = denied ? <ErrorPage code="403" standalone /> : route?.render(ctx)
  else page = (
    <Shell crumbs={crumbs}>
      <PageErrorBoundary resetKey={router.path}>
        {denied ? <ErrorPage code="403" /> : route ? route.render(ctx) : <ErrorPage code="404" />}
      </PageErrorBoundary>
    </Shell>
  )

  return (
    <Direction dir={dir} onDirChange={(next) => actions.setAppearance({ dir: next })} data-frontdesk="" lang={language} className="min-h-svh bg-background [font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif)] text-foreground antialiased">
      <style href="fd-appearance" precedence="default">{appearanceStyles}</style>
      <PageEffects title={title} workspaceName={state.settings.name} documentTitle={frontdeskPageTitle(seoPath, language)} />
      {seo?.jsonLd.map((block, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeFrontdeskJsonLd(block) }} />
      ))}
      <LanguageOverride.Provider value={publicPage ? language : null}>
        <AskSlot endpoint={publicPage ? null : askEndpoint}>
          <PageErrorBoundary resetKey={router.path}>{page}</PageErrorBoundary>
        </AskSlot>
      </LanguageOverride.Provider>
      <ToastRegion toaster={toaster} side="bottom" aria-label={translate(language, "Notifications")} className="max-w-[calc(100vw-24px)] left-3! right-auto! rtl:right-3! rtl:left-auto! max-sm:bottom-[72px]!">
        {(item) => (
          <Toast>
            <ToastIcon type={item.type} />
            <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
              <ToastTitle />
              <ToastDescription />
            </div>
            {item.action && <ToastAction />}
            {item.dismissible !== false && <ToastClose aria-label={translate(language, "Dismiss")} />}
          </Toast>
        )}
      </ToastRegion>
    </Direction>
  )
}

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
