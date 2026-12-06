"use client"

/* Frontdesk's router: real page addresses with the History API and nothing else, so the admin
   mounts on one catch-all route in Next.js, React Router or a plain Vite app.

   - Every address lives under `basePath` ("/admin" by default): `/admin/crm/deals/deal-001`.
   - Pages are a route table (routes.tsx): a pattern like "/crm/deals/:id", a title, a layout
     ("shell" pages sit in the sidebar shell, "bare" pages such as sign in stand alone) and a render
     function. An unknown address renders the in-shell "not found" page.
   - Links are real `<a href>` (middle-click and "open in new tab" work). `useLink(to)` gives the
     `href` and an `onClick` that takes over plain left clicks only. Pass it to a Keyframery part:
     `<Button render={<a {...useLink("/crm/deals")} />}>Deals</Button>`.
   - After a navigation the page scrolls to the top, focus moves to the page's heading (the
     element with `data-page-heading`) and the document title follows the page. */

import * as React from "react"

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
  render: (ctx: RouteContext) => React.ReactNode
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

type Router = {
  basePath: string
  /** The address inside the admin, without the base path or the query: "/crm/deals/deal-001". */
  path: string
  query: URLSearchParams
  /** The shell's internal page scroller, present when Ask has a dock. */
  pageScroller: React.RefObject<HTMLDivElement | null>
  match: Match | null
  routes: RouteDef[]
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
  visits: number
  /** Whether the current history entry was opened by an assistant. */
  openedByAgent: boolean
}

const RouterContext = React.createContext<Router | null>(null)

export function useRouter() {
  const router = React.useContext(RouterContext)
  if (!router) throw new Error("useRouter must be used inside <Frontdesk>.")
  return router
}

export function RouterProvider({
  basePath,
  routes,
  initialPath = "/",
  allowRoute,
  children,
}: {
  basePath: string
  routes: RouteDef[]
  allowRoute?: (route: RouteDef) => boolean
  /** The address to render on the server, inside the admin: "/crm/deals/deal-001". */
  initialPath?: string
  children: React.ReactNode
}) {
  const base = basePath.replace(/\/+$/, "")
  const [visits, setVisits] = React.useState(0)
  const pageScroller = React.useRef<HTMLDivElement>(null)
  const positions = React.useRef(new Map<string, typeof scrollOrigin>())
  const pendingScroll = React.useRef<typeof scrollOrigin>(undefined)
  const subscribe = React.useCallback((notify: () => void) => {
    let entry = scrollEntry()
    let pathname = window.location.pathname
    const onLocation = (restore: boolean) => {
      const el = pageScroller.current
      if (el) positions.current.set(entry, { top: el.scrollTop, left: el.scrollLeft })
      entry = scrollEntry()
      const nextPath = window.location.pathname
      pendingScroll.current = restore ? positions.current.get(entry) ?? scrollOrigin
        : nextPath !== pathname ? scrollOrigin : undefined
      pathname = nextPath
      notify()
    }
    const onNavigate = () => onLocation(false)
    const onPop = () => {
      onLocation(true)
      setVisits((n) => n + 1)
    }
    window.addEventListener(NAVIGATE, onNavigate)
    window.addEventListener("popstate", onPop)
    return () => {
      window.removeEventListener(NAVIGATE, onNavigate)
      window.removeEventListener("popstate", onPop)
    }
  }, [])
  const full = React.useSyncExternalStore(subscribe, readLocation, () => base + (initialPath === "/" ? "" : initialPath))
  React.useLayoutEffect(() => {
    if (pendingScroll.current) pageScroller.current?.scrollTo(pendingScroll.current)
    pendingScroll.current = undefined
  }, [full, visits])

  const [pathname, search = ""] = full.split("?")
  const inside = pathname === base || pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : "/"
  const path = clean(inside)
  const query = React.useMemo(() => new URLSearchParams(search), [search])
  const match = React.useMemo(() => resolve(routes, path), [routes, path])
  const openedByAgent = typeof window !== "undefined" && window.history.state?.frontdeskAgent === true

  const value = React.useMemo<Router>(() => {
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
      const pathname = target === "/" ? base || "/" : base + target
      return search ? `${pathname}?${search}` : pathname
    }
    const go = (url: string, replace?: boolean) => {
      if (url === readLocation()) return
      window.history[replace ? "replaceState" : "pushState"]({
        ...(replace && window.history.state),
        frontdeskAgent: currentAgentSource() === "agent",
      }, "", url)
      window.dispatchEvent(new Event(NAVIGATE))
    }
    return {
      basePath: base,
      path,
      query,
      pageScroller,
      match,
      routes,
      visits,
      openedByAgent,
      href,
      exists: (to) => !!resolve(routes, to.split("?")[0]),
      canOpen: (to) => {
        const target = resolve(routes, to.split("?")[0])
        return !!target && (allowRoute?.(target.route) ?? true)
      },
      navigate: (to, options) => {
        const samePage = clean(to.split("?")[0]) === path
        go(href(to), options?.replace)
        if (!samePage) {
          setVisits((n) => n + 1)
          window.scrollTo({ top: 0 })
        }
      },
      setQuery: (next, options) => {
        // A control can update multiple query keys before React renders again.
        const params = new URLSearchParams(window.location.search)
        for (const [key, v] of Object.entries(next)) {
          if (v === null || v === "") params.delete(key)
          else params.set(key, v)
        }
        const q = params.toString()
        go(href(`${path}${q ? `?${q}` : ""}`), options?.replace ?? true)
      },
      back: () => window.history.back(),
      forward: () => window.history.forward(),
    }
  }, [base, path, query, match, routes, visits, openedByAgent, allowRoute])

  return <RouterContext value={value}>{children}</RouterContext>
}

/* ------------------------------------------------------------------ links */

/** A plain left click with no modifier on a link that stays in this tab. */
function isPlainClick(event: React.MouseEvent<HTMLElement>) {
  const target = (event.currentTarget as HTMLAnchorElement).getAttribute?.("target")
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && (!target || target === "_self")
}

/** `href` and `onClick` for a link to a page inside the admin. Spread them on the `<a>` you pass to a part's `render`. */
export function useLink(to: string, options?: { replace?: boolean; onNavigate?: () => void }) {
  const router = useRouter()
  return {
    href: router.href(to),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      router.navigate(to, options)
      options?.onNavigate?.()
    },
  }
}

/** The same as `useLink`, for lists where a hook per row isn't possible. */
export function linkProps(router: Router, to: string, onNavigate?: () => void) {
  return {
    href: router.href(to),
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if (!isPlainClick(event)) return
      event.preventDefault()
      router.navigate(to)
      onNavigate?.()
    },
  }
}

/* ------------------------------------------------------------------ after a navigation */

/** Sets the document title, and on each new page moves focus to its heading, or to the field marked
    `data-page-autofocus` on a page whose point is typing (sign in, the two-step code). Render it once inside the page area. */
export function PageEffects({ title, workspaceName, documentTitle }: { title: string; workspaceName: string; documentTitle?: string }) {
  const { path, visits } = useRouter()
  React.useEffect(() => {
    const before = document.title
    const next = documentTitle ?? `${title} · ${workspaceName}`
    const applyTitle = () => {
      if (document.title !== next) document.title = next
    }
    applyTitle()
    // The host may stream its preview title after the embedded route has hydrated.
    const head = documentTitle ? new MutationObserver(applyTitle) : null
    head?.observe(document.head, { childList: true, characterData: true, subtree: true })
    return () => {
      head?.disconnect()
      if (document.title === next) document.title = before
    }
  }, [path, title, workspaceName, documentTitle])
  React.useEffect(() => {
    if (visits === 0) return
    const marked = document.querySelector<HTMLElement>("[data-page-autofocus]")
    const field = marked?.matches("input, textarea") ? marked : marked?.querySelector<HTMLElement>("input, textarea")
    ;(field ?? document.querySelector<HTMLElement>("[data-page-heading]"))?.focus({ preventScroll: true })
  }, [path, visits])
  return null
}
