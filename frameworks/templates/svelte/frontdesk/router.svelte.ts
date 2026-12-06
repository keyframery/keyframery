/* Frontdesk's router: real page addresses with the History API and nothing else, so the admin
   mounts on one catch-all route in SvelteKit or a plain Vite app.

   - Every address lives under `basePath` ("/admin" by default): `/admin/crm/deals/deal-001`.
   - Pages are a route table (routes.ts): a pattern like "/crm/deals/:id", a title, a layout
     ("shell" pages sit in the sidebar shell, "bare" pages such as sign in stand alone) and a render
     function. An unknown address renders the in-shell "not found" page.
   - Links are real `<a href>` (middle-click and "open in new tab" work). `linkProps(router, to)` gives the
     `href` and an `onclick` that takes over plain left clicks only.
   - After a navigation the page scrolls to the top, focus moves to the page's heading (the
     element with `data-page-heading`) and the document title follows the page. */

import { getContext, onMount, setContext, tick, type Component } from "svelte"

import { currentAgentSource } from "./agent"
import type { Permission } from "./data"

export type Params = Record<string, string>

export type RouteContext = {
  params: Params
  query: URLSearchParams
}

export type Crumb = { label: string; to?: string }

export type RoutePage = { component: Component<any>; props: Record<string, unknown>; key?: string }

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
  deferred?: boolean
  /** The trail above the title, excluding the workspace name. Defaults to the title alone. */
  crumbs?: (ctx: RouteContext) => Crumb[]
  render: (ctx: RouteContext) => RoutePage
}

/** Bind a view to the props it needs from the address. `key` remounts the view when it changes (React's `key`). */
export function page<Props extends Record<string, any>>(
  component: Component<Props>,
  props?: (ctx: RouteContext) => Props,
  key?: (ctx: RouteContext) => string,
): RouteDef["render"] {
  return (ctx) => ({ component: component as Component<any>, props: props?.(ctx) ?? {}, key: key?.(ctx) })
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

export type Router = {
  basePath: string
  /** The address inside the admin, without the base path or the query: "/crm/deals/deal-001". */
  readonly path: string
  readonly query: URLSearchParams
  readonly match: Match | null
  pageScroller?: HTMLElement
  routes: RouteDef[]
  /** Goes to an address inside the admin and reports whether the browser reached it. */
  navigate: (to: string, options?: { replace?: boolean }) => boolean | Promise<boolean>
  /** Changes the query of the current address, keeping the page. `null` removes a key. */
  setQuery: (next: Record<string, string | null>, options?: { replace?: boolean }) => void
  /** The full address of a path inside the admin, for an `href`. */
  href: (to: string) => string
  /** Whether a path inside the admin is a page that exists. */
  exists: (to: string) => boolean
  /** Whether a page exists and the current role can open it. */
  canOpen: (to: string) => boolean
  /** Whether the destination has a finished page. */
  isReady: (to: string) => boolean
  back: () => void
  forward: () => void
  /** Bumps on every navigation, for the progress line. */
  readonly visits: number
  /** Whether the current history entry was opened by an assistant. */
  readonly openedByAgent: boolean
}

/** A host may provide its own shallow history writer (SvelteKit's `goto(url, { shallow: true, state })`) so it
    tracks Back/Forward alongside Frontdesk. Keep the entry identity and the agent marker in `state`. */
export type WriteHistory = (
  url: string,
  replace: boolean,
  state: { frontdeskAgent: boolean; frontdeskScrollEntry: string },
) => void | Promise<void>

const routerKey = Symbol("frontdesk-router")
const readLocation = () => window.location.pathname + window.location.search
const scrollOrigin = { top: 0, left: 0 }
const newScrollEntry = () => crypto.getRandomValues(new Uint32Array(4)).join("-")

function readScrollEntry(writtenKey?: string): string {
  const state = window.history.state
  const key = state?.frontdeskScrollEntry
  if (typeof key === "string" && key && (writtenKey === undefined || key === writtenKey)) return key
  const created = writtenKey ?? newScrollEntry()
  // A shallow router may store the supplied state inside its own metadata. Patch the
  // browser entry directly, preserving that metadata without starting a host navigation.
  History.prototype.replaceState.call(window.history, { ...state, frontdeskScrollEntry: created }, "")
  return created
}

const writeBrowserHistory: WriteHistory = (url, replace, state) => {
  window.history[replace ? "replaceState" : "pushState"]({ ...(replace && window.history.state), ...state }, "", url)
}

export function provideRouter(
  basePath: string,
  routes: RouteDef[],
  initialPath?: string,
  allowRoute?: (route: RouteDef) => boolean,
  writeHistory: WriteHistory = writeBrowserHistory,
  readAgentEntry?: () => boolean,
): Router {
  const base = basePath.replace(/\/+$/, "")
  // A host that server-renders passes the address, so the first client render matches the server's.
  let full = $state(initialPath === undefined && typeof window !== "undefined"
    ? readLocation()
    : base + (initialPath === undefined || initialPath === "/" ? "" : initialPath))
  let visits = $state(0)
  let openedByAgent = $state(false)
  let pageScroller = $state<HTMLElement>()
  const positions = new Map<string, typeof scrollOrigin>()
  let entry = ""
  let pendingWrite: Promise<boolean> | undefined
  let disposed = false

  let pathname = $derived(full.split("?")[0])
  let inside = $derived(pathname === base || pathname.startsWith(base + "/") ? pathname.slice(base.length) : "/")
  let path = $derived(clean(inside))
  let query = $derived(new URLSearchParams(full.slice(pathname.length)))
  let match = $derived(resolve(routes, path))

  const href = (to: string) => {
    const [p, q] = to.split("?")
    const target = clean(p)
    // Public pages keep the reader's language from link to link; `lang=en` names the default, which has no parameter.
    let search = q
    if (target === "/front" || target.startsWith("/front/")) {
      const locale = query.get("lang")
      const params = new URLSearchParams(q)
      if (!params.has("lang") && (locale === "es" || locale === "ar")) params.set("lang", locale)
      if (params.get("lang") === "en") params.delete("lang")
      search = params.toString()
    }
    const address = target === "/" ? base || "/" : base + target
    return search ? `${address}?${search}` : address
  }
  const sync = () => {
    full = readLocation()
    openedByAgent = window.history.state?.frontdeskAgent === true
  }
  const restoreScroll = (position: typeof scrollOrigin) => {
    const visit = visits
    void tick().then(() => {
      if (visits === visit) pageScroller?.scrollTo(position)
    })
  }
  const rememberScroll = () => {
    if (pageScroller && entry) positions.set(entry, { top: pageScroller.scrollTop, left: pageScroller.scrollLeft })
  }
  const go = (url: string, replace: boolean, nextPage: boolean, frontdeskAgent: boolean): boolean | Promise<boolean> => {
    const target = new URL(url, window.location.href)
    const address = target.pathname + target.search
    if (address === readLocation()) return true
    rememberScroll()
    const frontdeskScrollEntry = replace ? entry || readScrollEntry() : newScrollEntry()
    const complete = () => {
      if (disposed) return false
      sync()
      if (full !== address) return false
      entry = readScrollEntry(frontdeskScrollEntry)
      if (nextPage) {
        visits += 1
        if (pageScroller) restoreScroll(scrollOrigin)
        else window.scrollTo({ top: 0 })
      }
      return true
    }
    let result: ReturnType<WriteHistory>
    try {
      result = writeHistory(url, replace, { frontdeskAgent, frontdeskScrollEntry })
    } catch {
      return complete()
    }
    // A host can resolve a cancelled navigation or reject after it has already written the URL.
    // The location is the source of truth in both cases.
    return result ? result.then(complete, complete) : complete()
  }

  const writeInOrder = (write: () => boolean | Promise<boolean>) => {
    const run = () => !disposed && write()
    const result = pendingWrite ? pendingWrite.then(run, run) : run()
    if (typeof result !== "boolean") {
      pendingWrite = result
      const clear = () => { if (pendingWrite === result) pendingWrite = undefined }
      void result.then(clear, clear)
    }
    return result
  }

  onMount(() => {
    sync()
    entry = readScrollEntry()
    /* Back and forward count as navigations for the progress line too. */
    const pop = () => {
      rememberScroll()
      sync()
      entry = readScrollEntry()
      visits += 1
      restoreScroll(positions.get(entry) ?? scrollOrigin)
    }
    window.addEventListener("popstate", pop)
    return () => {
      disposed = true
      window.removeEventListener("popstate", pop)
    }
  })

  return setContext<Router>(routerKey, {
    basePath: base,
    get path() { return path },
    get query() { return query },
    get match() { return match },
    get visits() { return visits },
    get pageScroller() { return pageScroller },
    set pageScroller(node) { pageScroller = node },
    get openedByAgent() { return readAgentEntry?.() ?? openedByAgent },
    routes,
    href,
    exists: (to) => !!resolve(routes, to.split("?")[0]),
    canOpen: (to) => {
      const target = resolve(routes, to.split("?")[0])
      return !!target && (allowRoute?.(target.route) ?? true)
    },
    isReady: (to) => {
      const target = resolve(routes, to.split("?")[0])
      return !!target && !target.route.deferred
    },
    navigate: (to, options) => {
      const frontdeskAgent = currentAgentSource() === "agent"
      return writeInOrder(() => go(href(to), options?.replace ?? false, clean(to.split("?")[0]) !== path, frontdeskAgent))
    },
    setQuery: (next, options) => {
      const frontdeskAgent = currentAgentSource() === "agent"
      const from = pathname
      const visit = visits
      void writeInOrder(() => {
        // A delayed filter belongs to the visit that issued it. Start from the latest
        // committed query so a cancelled host write does not leak into the next patch.
        if (from !== window.location.pathname || visit !== visits) return false
        const params = new URLSearchParams(window.location.search)
        for (const [key, value] of Object.entries(next)) {
          if (value === null || value === "") params.delete(key)
          else params.set(key, value)
        }
        const q = params.toString()
        return go(href(path + (q ? "?" + q : "")), options?.replace ?? true, false, frontdeskAgent)
      })
    },
    back: () => window.history.back(),
    forward: () => window.history.forward(),
  })
}

export function useRouter(): Router {
  const router = getContext<Router>(routerKey)
  if (!router) throw new Error("useRouter must be used inside <Frontdesk>.")
  return router
}

/* ------------------------------------------------------------------ links */

/** A plain left click with no modifier on a link that stays in this tab. */
function isPlainClick(event: MouseEvent) {
  const target = (event.currentTarget as HTMLAnchorElement | null)?.getAttribute?.("target")
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && (!target || target === "_self")
}

/** `href` and `onclick` for a link to a page inside the admin. Spread them on an `<a>`, or pass `onclick`
    to a Keyframery part and put the `href` on the `<a>` it renders. */
export function linkProps(router: Router, to: string, onNavigate?: () => void, options?: { replace?: boolean }) {
  return {
    href: router.href(to),
    onclick: (event: MouseEvent) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      const committed = router.navigate(to, options)
      if (!onNavigate) return
      if (typeof committed === "boolean") {
        if (committed) onNavigate()
      } else {
        void committed.then((reached) => { if (reached) onNavigate() })
      }
    },
  }
}
