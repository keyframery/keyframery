/* Backroom owns the addresses under its base path through the History API. Hosts only
   need to serve the same Backroom component for every address below that path. */
import { computed, inject, onMounted, onUnmounted, provide, ref, type InjectionKey, type VNode } from "vue"

export type Params = Record<string, string>
export type RouteContext = { params: Params; query: URLSearchParams }
export type Crumb = { label: string; to?: string }
export type RouteDef = {
  pattern: string
  title: string | ((ctx: RouteContext) => string)
  layout?: "shell" | "bare"
  auth?: boolean
  crumbs?: (ctx: RouteContext) => Crumb[]
  render: (ctx: RouteContext) => VNode
}
export type Match = { route: RouteDef; params: Params }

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

const NAVIGATE = "backroom:navigate"
const readLocation = () => window.location.pathname + window.location.search

export type Router = {
  readonly basePath: string
  readonly path: string
  readonly query: URLSearchParams
  readonly match: Match | null
  readonly routes: RouteDef[]
  readonly visits: number
  href: (to: string) => string
  exists: (to: string) => boolean
  navigate: (to: string, options?: { replace?: boolean }) => void
  setQuery: (next: Record<string, string | null>, options?: { replace?: boolean }) => void
  back: () => void
  forward: () => void
}
const routerKey: InjectionKey<Router> = Symbol("backroom-router")

export function provideRouter(basePath: () => string, routes: RouteDef[], initialPath?: string) {
  const base = computed(() => basePath().replace(/\/+$/, ""))
  const location = ref(base.value + (initialPath ?? "/"))
  const visits = ref(0)
  const split = computed(() => {
    const [pathname, search = ""] = location.value.split("?")
    const inside = pathname === base.value || pathname.startsWith(`${base.value}/`) ? pathname.slice(base.value.length) : "/"
    return { path: clean(inside), search }
  })
  const path = computed(() => split.value.path)
  const query = computed(() => new URLSearchParams(split.value.search))
  const match = computed(() => resolve(routes, path.value))

  const sync = () => { location.value = readLocation() }
  const onPop = () => {
    sync()
    visits.value++
  }
  onMounted(() => {
    sync()
    window.addEventListener("popstate", onPop)
    window.addEventListener(NAVIGATE, sync)
  })
  onUnmounted(() => {
    window.removeEventListener("popstate", onPop)
    window.removeEventListener(NAVIGATE, sync)
  })

  const href = (to: string) => {
    const [p, q] = to.split("?")
    const target = clean(p)
    return `${base.value}${target === "/" ? "" : target}${q ? `?${q}` : ""}` || "/"
  }
  const go = (url: string, replace?: boolean) => {
    if (url === readLocation()) return
    window.history[replace ? "replaceState" : "pushState"](window.history.state, "", url)
    window.dispatchEvent(new Event(NAVIGATE))
  }
  provide(routerKey, {
    get basePath() { return base.value },
    get path() { return path.value },
    get query() { return query.value },
    get match() { return match.value },
    get visits() { return visits.value },
    routes,
    href,
    exists: (to) => !!resolve(routes, to.split("?")[0]),
    navigate(to, options) {
      const samePage = clean(to.split("?")[0]) === path.value
      go(href(to), options?.replace)
      if (!samePage) {
        visits.value++
        window.scrollTo({ top: 0 })
      }
    },
    setQuery(next, options) {
      const params = new URLSearchParams(query.value)
      for (const [key, value] of Object.entries(next)) {
        if (value === null || value === "") params.delete(key)
        else params.set(key, value)
      }
      const search = params.toString()
      go(href(`${path.value}${search ? `?${search}` : ""}`), options?.replace ?? true)
    },
    back: () => window.history.back(),
    forward: () => window.history.forward(),
  })
}

export function useRouter() {
  const router = inject(routerKey)
  if (!router) throw new Error("useRouter must be used inside <Backroom>.")
  return router
}

/** Take over plain left clicks. Keep modified clicks and links with other targets native. */
export function linkProps(router: Router, to: string, onNavigate?: () => void, options?: { replace?: boolean }) {
  return {
    href: router.href(to),
    onClick: (event: MouseEvent) => {
      const target = (event.currentTarget as HTMLElement | null)?.getAttribute("target")
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target && target !== "_self")) return
      event.preventDefault()
      router.navigate(to, options)
      onNavigate?.()
    },
  }
}

export function useLink(to: string, options?: { replace?: boolean; onNavigate?: () => void }) {
  return linkProps(useRouter(), to, options?.onNavigate, options)
}
