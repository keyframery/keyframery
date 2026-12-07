/* Frontdesk's router: real page addresses with the History API and nothing else, so the admin
   mounts on one catch-all route in Nuxt, a Vite app or any Vue host.

   - Every address lives under `basePath` ("/admin" by default): `/admin/crm/deals/deal-001`.
   - Pages are a route table (routes.ts): a pattern like "/crm/deals/:id", a title, a layout
     ("shell" pages sit in the sidebar shell, "bare" pages such as sign in stand alone) and a render
     function. An unknown address renders the in-shell "not found" page.
   - Links are real `<a href>` (middle-click and "open in new tab" work). `linkProps(router, to)` gives the
     `href` and an `onClick` that takes over plain left clicks only. Bind it on the `<a>` a part renders:
     `<Button><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/crm/deals'))"><component :is="children" /></a></template>Deals</Button>`.
   - After a navigation the page scrolls to the top, focus moves to the page's heading (the
     element with `data-page-heading`) and the document title follows the page (usePageEffects). */

import { computed, inject, onMounted, onScopeDispose, provide, ref, watch, type InjectionKey, type Ref, type VNode } from "vue"

import { currentAgentSource } from "./agent"
import type { Permission } from "./data"

export type Params = Record<string, string>

export type RouteContext = {
  params: Params
  query: URLSearchParams
}

export type Crumb = { label: string; to?: string }

export type RouteDef = {
  /** "/", "/crm/deals", "/crm/deals/:id". */
  pattern: string
  /** The page's name, for the document title, the breadcrumb and the command menu. */
  title: string | ((ctx: RouteContext) => string)
  /** "shell" (default) renders inside the sidebar and header; "bare" renders full screen (sign in, error pages). */
  layout?: "shell" | "bare"
  /** Needs a signed-in person (default: true for shell pages, false for bare ones). */
  auth?: boolean
  permission?: Permission
  /** The trail above the title, excluding the workspace name. Defaults to the title alone. */
  crumbs?: (ctx: RouteContext) => Crumb[]
  render: (ctx: RouteContext) => VNode
}

export type Match = { route: RouteDef; params: Params }

/* ------------------------------------------------------------------ matching */

const clean = (path: string) => {
  const trimmed = path.replace(/\/+$/, "")
  return trimmed === "" ? "/" : trimmed.startsWith("/") ? trimmed : `/${trimmed}`
}

export function matchPattern(pattern: string, path: string): Params | null {
  const want = clean(pattern).split("/")
  const have = clean(path).split("/")
  if (want.length !== have.length) return null
  const params: Params = {}
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) {
      if (!have[i]) return null
      try {
        params[want[i].slice(1)] = decodeURIComponent(have[i])
      } catch {
        return null
      }
    } else if (want[i] !== have[i]) return null
  }
  return params
}

export function resolve(routes: RouteDef[], path: string): Match | null {
  for (const route of routes) {
    const params = matchPattern(route.pattern, path)
    if (params) return { route, params }
  }
  return null
}

export const titleOf = (route: RouteDef, ctx: RouteContext) => (typeof route.title === "function" ? route.title(ctx) : route.title)

/* ------------------------------------------------------------------ the address */

const NAVIGATE = "frontdesk:navigate"
const SCROLL_ENTRY = "frontdeskScrollEntry"
const scrollOrigin = { top: 0, left: 0 }

function scrollEntry() {
  const current = window.history.state?.[SCROLL_ENTRY] as string | undefined
  if (current) return current
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-")
  window.history.replaceState({ ...window.history.state, [SCROLL_ENTRY]: id }, "")
  return id
}
const readLocation = () => window.location.pathname + window.location.search

export type Router = {
  readonly basePath: string
  /** The address inside the admin, without the base path or the query: "/crm/deals/deal-001". */
  readonly path: string
  readonly query: URLSearchParams
  readonly pageScroller: Ref<HTMLDivElement | null>
  readonly match: Match | null
  readonly routes: RouteDef[]
  /** Goes to an address inside the admin: "/crm/deals/deal-001", "/?period=7". */
  navigate: (to: string, options?: { replace?: boolean }) => void
  /** Changes the query of the current address, keeping the page. `null` removes a key. */
  setQuery: (next: Record<string, string | null>, options?: { replace?: boolean }) => void
  /** The full address of a path inside the admin, for an `href`. */
  href: (to: string) => string
  /** Whether a path inside the admin is a page that exists. */
  exists: (to: string) => boolean
  /** Whether a page exists and the current role can open it. */
  canOpen: (to: string) => boolean
  back: () => void
  forward: () => void
  /** Bumps on every navigation, for the progress line. */
  readonly visits: number
  /** Whether the current history entry was opened by an assistant. */
  readonly openedByAgent: boolean
}

const routerKey: InjectionKey<Router> = Symbol("frontdesk-router")

export function useRouter() {
  const router = inject(routerKey)
  if (!router) throw new Error("useRouter must be used inside <Frontdesk>.")
  return router
}

export function provideRouter({ basePath, routes, initialPath, allowRoute }: {
  basePath: () => string
  routes: RouteDef[]
  /** The address to render on the server, inside the admin: "/crm/deals/deal-001". */
  initialPath?: string
  allowRoute?: (route: RouteDef) => boolean
}) {
  const base = computed(() => basePath().replace(/\/+$/, ""))
  /* The server and the hydrating client render `initialPath`; the address takes over once mounted. */
  const start = initialPath ?? "/"
  const full = ref(base.value + (start === "/" ? "" : start))
  const visits = ref(0)
  const historyState = ref<unknown>(null)
  const pageScroller = ref<HTMLDivElement | null>(null)
  const positions = new Map<string, typeof scrollOrigin>()
  let entry: string
  let pathname: string
  let pendingScroll: typeof scrollOrigin | undefined

  const split = computed(() => {
    const [pathname, search = ""] = full.value.split("?")
    const inside = pathname === base.value || pathname.startsWith(`${base.value}/`) ? pathname.slice(base.value.length) : "/"
    return { path: clean(inside), search }
  })
  const path = computed(() => split.value.path)
  const query = computed(() => new URLSearchParams(split.value.search))
  const match = computed(() => resolve(routes, path.value))

  const sync = () => {
    full.value = readLocation()
    historyState.value = window.history.state
  }
  const onLocation = (restore: boolean) => {
    const el = pageScroller.value
    if (el?.isConnected) positions.set(entry, { top: el.scrollTop, left: el.scrollLeft })
    entry = scrollEntry()
    const nextPath = window.location.pathname
    pendingScroll = restore ? positions.get(entry) ?? scrollOrigin
      : nextPath !== pathname ? scrollOrigin : undefined
    pathname = nextPath
    sync()
  }
  const onNavigate = () => onLocation(false)
  watch([full, visits, pageScroller], () => {
    const scroller = pageScroller.value
    if (!pendingScroll || !scroller?.isConnected) return
    scroller.scrollTo(pendingScroll)
    pendingScroll = undefined
  }, { flush: "post" })
  /* Back and forward count as navigations for the progress line too. */
  const onPop = () => {
    onLocation(true)
    visits.value++
  }
  onMounted(() => {
    entry = scrollEntry()
    pathname = window.location.pathname
    sync()
    window.addEventListener("popstate", onPop)
    window.addEventListener(NAVIGATE, onNavigate)
  })
  onScopeDispose(() => {
    if (typeof window === "undefined") return
    window.removeEventListener("popstate", onPop)
    window.removeEventListener(NAVIGATE, onNavigate)
  })

  const href = (to: string) => {
    const [p, q] = to.split("?")
    const target = clean(p)
    // Public pages keep the reader's language from link to link; `lang=en` names the default, which has no parameter.
    let search = q
    if (target === "/front" || target.startsWith("/front/")) {
      const locale = query.value.get("lang")
      const params = new URLSearchParams(q)
      if (!params.has("lang") && (locale === "es" || locale === "ar")) params.set("lang", locale)
      if (params.get("lang") === "en") params.delete("lang")
      search = params.toString()
    }
    const pathname = target === "/" ? base.value || "/" : base.value + target
    return search ? `${pathname}?${search}` : pathname
  }
  const go = (url: string, replace?: boolean) => {
    if (url === readLocation()) return
    window.history[replace ? "replaceState" : "pushState"]({ ...(replace && window.history.state), frontdeskAgent: currentAgentSource() === "agent" }, "", url)
    window.dispatchEvent(new Event(NAVIGATE))
  }

  const router: Router = {
    get basePath() { return base.value },
    get path() { return path.value },
    get query() { return query.value },
    pageScroller,
    get match() { return match.value },
    get visits() { return visits.value },
    get openedByAgent() {
      const state = historyState.value as { frontdeskAgent?: unknown } | null
      return state?.frontdeskAgent === true
    },
    routes,
    href,
    exists: (to) => !!resolve(routes, to.split("?")[0]),
    canOpen: (to) => {
      const target = resolve(routes, to.split("?")[0])
      return !!target && (allowRoute?.(target.route) ?? true)
    },
    navigate(to, options) {
      const samePage = clean(to.split("?")[0]) === path.value
      go(href(to), options?.replace)
      if (!samePage) {
        visits.value++
        window.scrollTo({ top: 0 })
      }
    },
    setQuery(next, options) {
      // A control can update multiple query keys before Vue renders again.
      const params = new URLSearchParams(window.location.search)
      for (const [key, v] of Object.entries(next)) {
        if (v === null || v === "") params.delete(key)
        else params.set(key, v)
      }
      const q = params.toString()
      go(href(`${path.value}${q ? `?${q}` : ""}`), options?.replace ?? true)
    },
    back: () => window.history.back(),
    forward: () => window.history.forward(),
  }
  provide(routerKey, router)
  return router
}

/* ------------------------------------------------------------------ links */

/** A plain left click with no modifier on a link that stays in this tab. */
function isPlainClick(event: MouseEvent) {
  const target = (event.currentTarget as HTMLElement | null)?.getAttribute?.("target")
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && (!target || target === "_self")
}

/** `href` and `onClick` for a link to a page inside the admin. Bind them on the `<a>` a part renders. */
export function linkProps(router: Router, to: string, onNavigate?: () => void, options?: { replace?: boolean }) {
  return {
    href: router.href(to),
    onClick: (event: MouseEvent) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      router.navigate(to, options)
      onNavigate?.()
    },
  }
}

/** The same as `linkProps`, with the router from the component. */
export function useLink(to: string, options?: { replace?: boolean; onNavigate?: () => void }) {
  return linkProps(useRouter(), to, options?.onNavigate, options)
}

/* ------------------------------------------------------------------ after a navigation */

/** Sets the document title, and on each new page moves focus to its heading, or to the field marked
    `data-page-autofocus` on a page whose point is typing (sign in, the two-step code). Call it once in the app. */
export function usePageEffects(title: () => string, workspaceName: () => string, documentTitle: () => string | undefined) {
  const router = useRouter()
  onMounted(() => {
    watch(() => [router.path, title(), workspaceName(), documentTitle()] as const, ([, page, workspace, full], _, onCleanup) => {
      const before = document.title
      const next = full ?? `${page} · ${workspace}`
      const applyTitle = () => {
        if (document.title !== next) document.title = next
      }
      applyTitle()
      // The host may stream its preview title after the embedded route has hydrated.
      const head = full ? new MutationObserver(applyTitle) : null
      head?.observe(document.head, { childList: true, characterData: true, subtree: true })
      onCleanup(() => {
        head?.disconnect()
        if (document.title === next) document.title = before
      })
    }, { immediate: true })
  })
  watch(() => [router.path, router.visits] as const, () => {
    if (router.visits === 0) return
    const marked = document.querySelector<HTMLElement>("[data-page-autofocus]")
    const field = marked?.matches("input, textarea") ? marked : marked?.querySelector<HTMLElement>("input, textarea")
    ;(field ?? document.querySelector<HTMLElement>("[data-page-heading]"))?.focus({ preventScroll: true })
  }, { flush: "post" })
}
