<script setup lang="ts">
import { computed, h } from "vue"

import { Direction } from "@/components/keyframery/direction"
import { Toast, ToastAction, ToastClose, ToastDescription, ToastIcon, ToastRegion, ToastTitle } from "@/components/keyframery/toast"

import { useApplyAppearance, useRememberAppearance } from "./appearance"
import { AskSlot } from "./ask-slot"
import { LockScreenPage, SignedOutPage } from "./auth"
import { ErrorPage, PageErrorBoundary } from "./errors"
import { translate } from "./i18n"
import { titleOf, usePageEffects, useRouter } from "./router"
import { frontdeskLanguage, frontdeskPageTitle, frontdeskSeo, serializeFrontdeskJsonLd } from "./seo"
import { Shell } from "./shell"
import { can, me, provideStoreAppearance, toaster, useStore, type Dir } from "./store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ askEndpoint: string | null; siteUrl?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const route = computed(() => router.match?.route)
const publicPage = computed(() => router.path === "/front" || router.path.startsWith("/front/"))
// An app page opened with ?lang= shows that language for this visit only; the saved preference is left alone.
const visitLanguage = computed(() => {
  const queryLanguage = router.query.get("lang")
  return !publicPage.value && (queryLanguage === "en" || queryLanguage === "es" || queryLanguage === "ar") && frontdeskPageTitle(router.path) ? queryLanguage : null
})
const language = computed(() => publicPage.value ? frontdeskLanguage(router.query.get("lang")) : visitLanguage.value ?? state.appearance.language)
const dir = computed<Dir>(() => publicPage.value || visitLanguage.value ? language.value === "ar" ? "rtl" : "ltr" : state.appearance.dir)
const appearance = computed(() => ({ ...state.appearance, language: language.value, dir: dir.value }))
useApplyAppearance(() => appearance.value)
useRememberAppearance()
provideStoreAppearance(() => appearance.value)

const ctx = computed(() => ({ params: router.match?.params ?? {}, query: router.query }))
const bare = computed(() => route.value?.layout === "bare")
const needsAuth = computed(() => route.value ? route.value.auth ?? !bare.value : true)
const signedOut = computed(() => needsAuth.value && !me(state))
const locked = computed(() => needsAuth.value && !!state.session?.locked)
const denied = computed(() => !!route.value?.permission && !can(state, route.value.permission))
const publicError = computed(() => !me(state) && (router.path === "/errors/403" ? "403" : router.path === "/errors/404" ? "404" : null))
const title = computed(() => translate(language.value, signedOut.value ? "Signed out" : locked.value ? "Lock screen" : denied.value ? "Error 403" : route.value ? titleOf(route.value, ctx.value) : "Page not found"))
const crumbs = computed(() => (route.value?.crumbs?.(ctx.value) ?? [{ label: title.value }]).map((crumb) => ({ ...crumb, label: translate(language.value, crumb.label) })))
const seoPath = computed(() => signedOut.value ? "/signed-out" : locked.value ? "/lock-screen" : denied.value ? "/errors/403" : router.path)
const seo = computed(() => props.siteUrl ? frontdeskSeo(seoPath.value, { siteUrl: props.siteUrl, basePath: router.basePath, lang: language.value }) : null)
usePageEffects(() => title.value, () => state.settings.name, () => frontdeskPageTitle(seoPath.value, language.value))

/* Vue templates leave <script> out, so the JSON-LD blocks render through h(). */
const JsonLd = () => seo.value?.jsonLd.map((block, index) => h("script", { key: index, type: "application/ld+json", innerHTML: serializeFrontdeskJsonLd(block) })) ?? null

const page = computed(() => {
  if (publicError.value) return h(ErrorPage, { code: publicError.value, standalone: true })
  if (signedOut.value) return h(SignedOutPage)
  if (locked.value) return h(LockScreenPage)
  if (bare.value) return denied.value ? h(ErrorPage, { code: "403", standalone: true }) : route.value?.render(ctx.value)
  return h(Shell, { crumbs: crumbs.value }, () => h(PageErrorBoundary, { resetKey: router.path }, () => denied.value ? h(ErrorPage, { code: "403" }) : route.value ? route.value.render(ctx.value) : h(ErrorPage, { code: "404" })))
})
const Page = () => page.value
</script>

<template>
  <Direction
    :dir="dir"
    data-frontdesk=""
    :lang="language"
    class="min-h-svh bg-background [font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif)] text-foreground antialiased"
    @dir-change="(next: Dir) => actions.setAppearance({ dir: next })"
  >
    <JsonLd />
    <AskSlot :endpoint="askEndpoint" :available="!publicPage">
      <PageErrorBoundary :reset-key="router.path"><Page /></PageErrorBoundary>
    </AskSlot>
    <ToastRegion :toaster="toaster" side="bottom" :aria-label="translate(language, 'Notifications')" class="max-w-[calc(100vw-24px)] left-3! right-auto! rtl:right-3! rtl:left-auto! max-sm:bottom-[72px]!">
      <template #default="{ toast }">
        <Toast>
          <ToastIcon :type="toast?.type" />
          <div class="flex min-w-0 flex-1 flex-col gap-1 py-0.5"><ToastTitle /><ToastDescription /></div>
          <ToastAction v-if="toast?.action" />
          <ToastClose v-if="toast?.dismissible !== false" :aria-label="translate(language, 'Dismiss')" />
        </Toast>
      </template>
    </ToastRegion>
  </Direction>
</template>

<style>
/* Accent also reaches popup portals on body. The attribute is restored when Frontdesk unmounts. */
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
</style>
