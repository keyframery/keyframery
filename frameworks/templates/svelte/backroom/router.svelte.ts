/* Backroom owns every address under basePath through the browser's History API. */
import { getContext, onMount, setContext, type Component } from "svelte"

export type Params = Record<string, string>

export type RouteContext = {
  params: Params
  query: URLSearchParams
}

export type Crumb = { label: string; to?: string }

type RoutePage = { component: Component; props: Record<string, unknown>; key?: string }

export type RouteDef = {
  /** "/", "/orders", "/orders/:number". */
  pattern: string
  /** The page's name, for the document title, the breadcrumb and the command menu. */
  title: string | ((ctx: RouteContext) => string)
  /** "shell" (default) renders inside the sidebar and header; "bare" renders full screen (sign in, error pages). */
  layout?: "shell" | "bare"
  /** Needs a signed-in person (default: true for shell pages, false for bare ones). */
  auth?: boolean
  /** The trail above the title, not counting the store's name. Defaults to the title alone. */
  crumbs?: (ctx: RouteContext) => Crumb[]
  render: (ctx: RouteContext) => RoutePage
}

/** Bind a view to the typed props it needs from the address. */
export function page<Props extends Record<string, unknown>>(
  component: Component<Props>,
  props?: (ctx: RouteContext) => Props,
  key?: (ctx: RouteContext) => string,
): RouteDef["render"] {
  return (ctx) => ({ component: component as Component, props: props?.(ctx) ?? {}, key: key?.(ctx) })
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

export type Router = {
  basePath: string
  /** The address inside the admin, without the base path or the query: "/orders/1042". */
  path: string
  query: URLSearchParams
  match: Match | null
  routes: RouteDef[]
  /** Goes to an address inside the admin: "/orders/1042", "/?tab=analytics". */
  navigate: (to: string, options?: { replace?: boolean }) => void
  /** Changes the query of the current address, keeping the page. `null` removes a key. */
  setQuery: (next: Record<string, string | null>, options?: { replace?: boolean }) => void
  /** The full address of a path inside the admin, for an `href`. */
  href: (to: string) => string
  /** Whether a path inside the admin is a page that exists. */
  exists: (to: string) => boolean
  back: () => void
  forward: () => void
  /** Bumps on every navigation, for the progress line. */
  visits: number
}

/** A host may provide its shallow history API so it can track Back/Forward alongside Backroom. */
export type WriteHistory = (url: string, replace: boolean) => void | Promise<void>

const routerKey = Symbol("backroom-router")
const readLocation = () => window.location.pathname + window.location.search
const writeBrowserHistory: WriteHistory = (url, replace) => {
  window.history[replace ? "replaceState" : "pushState"](null, "", url)
}

export function provideRouter(
  basePath: string,
  routes: RouteDef[],
  initialPath?: string,
  writeHistory: WriteHistory = writeBrowserHistory,
): Router {
  const base = basePath.replace(/\/+$/, "")
  let full = $state(initialPath === undefined && typeof window !== "undefined"
    ? readLocation()
    : base + (initialPath === "/" ? "" : initialPath ?? ""))
  let visits = $state(0)

  let pathname = $derived(full.split("?")[0])
  let inside = $derived(pathname === base || pathname.startsWith(base + "/") ? pathname.slice(base.length) : "/")
  let path = $derived(clean(inside))
  let query = $derived(new URLSearchParams(full.slice(pathname.length)))
  let match = $derived(resolve(routes, path))

  const href = (to: string) => {
    const question = to.indexOf("?")
    const target = clean(question < 0 ? to : to.slice(0, question))
    return (base + (target === "/" ? "" : target) + (question < 0 ? "" : to.slice(question))) || "/"
  }
  const go = (url: string, replace = false, nextPage = false) => {
    if (url === readLocation()) return
    const update = () => {
      full = readLocation()
      if (nextPage) {
        visits += 1
        window.scrollTo({ top: 0 })
      }
    }
    const result = writeHistory(url, replace)
    if (result) void result.then(update)
    else update()
  }

  onMount(() => {
    full = readLocation()
    const pop = () => {
      full = readLocation()
      visits += 1
    }
    window.addEventListener("popstate", pop)
    return () => window.removeEventListener("popstate", pop)
  })

  return setContext<Router>(routerKey, {
    basePath: base,
    get path() { return path },
    get query() { return query },
    get match() { return match },
    get visits() { return visits },
    routes,
    href,
    exists: (to) => !!resolve(routes, to.split("?")[0]),
    navigate: (to, options) => {
      const nextPage = clean(to.split("?")[0]) !== path
      go(href(to), options?.replace, nextPage)
    },
    setQuery: (next, options) => {
      const params = new URLSearchParams(query)
      for (const [key, value] of Object.entries(next)) {
        if (value === null || value === "") params.delete(key)
        else params.set(key, value)
      }
      const q = params.toString()
      go(href(path + (q ? "?" + q : "")), options?.replace ?? true)
    },
    back: () => window.history.back(),
    forward: () => window.history.forward(),
  })
}

export function useRouter(): Router {
  const router = getContext<Router>(routerKey)
  if (!router) throw new Error("useRouter must be used inside <Backroom>.")
  return router
}

/** Take over ordinary navigation only. Modified clicks keep the anchor's normal behavior. */
export function linkProps(router: Router, to: string, onNavigate?: () => void) {
  return {
    href: router.href(to),
    onclick: (event: MouseEvent) => {
      const target = (event.currentTarget as HTMLAnchorElement | null)?.getAttribute?.("target")
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target && target !== "_self")) return
      event.preventDefault()
      router.navigate(to)
      onNavigate?.()
    },
  }
}
