/* The frame every signed-in page sits in: the sidebar (a column, an icon rail, two columns, or a sheet on a
   phone), the top navigation in the horizontal layout, the sticky header, the skip link, the progress line on
   navigation, and the panels the header opens. Pages render inside <main>.

   Sidebar styles: "inset" sets the page on a raised sheet beside the sidebar, "floating" lifts the
   sidebar off the page, "plain" is a column with a hairline. Density "compact" tightens the page
   and the sidebar through CSS variables (--fd-*), so pages that use them follow. */
import type { CSSProperties } from "vue"

import { translate } from "./i18n"
import { useRouter } from "./router"
import { nav, type NavLink } from "./routes"
import type { Appearance, State } from "./store"

export { default as Shell } from "./shell/Shell.vue"

/* Spacing that density changes. Pages read these too. */
export function densityVars(a: Appearance): CSSProperties {
  const compact = a.density === "compact"
  return {
    "--fd-content-width": a.width === "boxed" ? "1040px" : "100%",
    "--fd-page-x": compact ? "1rem" : "clamp(1rem, 3vw, 2rem)",
    "--fd-page-top": compact ? "1rem" : "1.75rem",
    "--fd-gap": compact ? "0.75rem" : "1rem",
    "--fd-section": compact ? "1.25rem" : "1.75rem",
    /* A table row that holds a photo or two lines of text. One-line rows keep the table's own height. */
    "--fd-row-tall": compact ? "3rem" : "3.5rem",
    "--sidebar-height": compact ? "1.75rem" : "2rem",
    "--sidebar-width": a.layout === "two-column" ? "18rem" : "16rem",
    "--sidebar-width-collapsed": "3.5rem",
    "--sidebar-width-mobile": "18rem",
    "--stat-padding": compact ? "1rem" : "1.25rem",
    "--stat-value-size": compact ? "24px" : "28px",
    "--card-padding": compact ? "1rem" : "1.25rem",
  }
}

/** The navigation groups with only the pages the current role can open. */
export function useNavigation() {
  const router = useRouter()
  return () => nav.map((group) => ({ ...group, items: group.items.filter((item) => router.canOpen(item.to)) })).filter((group) => group.items.length)
}

export const isActive = (path: string, to: string) =>
  path === to || (to !== "/" && path.startsWith(`${to}/`)) || (to === "/settings/profile" && path === "/settings")

export function badgeLabel(state: State, item: NavLink, count: string) {
  return translate(state.appearance.language, item.to === "/support/tickets" ? "{count} open" : "{count} unread").replace("{count}", count)
}
