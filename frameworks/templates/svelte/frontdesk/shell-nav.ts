import { translate } from "./i18n"
import { nav, type NavLink } from "./routes"
import type { Router } from "./router.svelte"
import type { State } from "./store"

/** The sidebar's groups, with only the pages the current role can open. */
export const navigation = (router: Router) =>
  nav.map((group) => ({ ...group, items: group.items.filter((item) => router.canOpen(item.to)) })).filter((group) => group.items.length)

export const isActive = (path: string, to: string) =>
  path === to || (to !== "/" && path.startsWith(`${to}/`)) || (to === "/settings/profile" && path === "/settings")

export function badgeLabel(state: State, item: NavLink, count: string) {
  return translate(state.appearance.language, item.to === "/support/tickets" ? "{count} open" : "{count} unread").replace("{count}", count)
}
