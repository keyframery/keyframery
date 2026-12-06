import { h } from "vue"

import type { Permission } from "./data"
import type { RouteDef } from "./router"
import PlaceholderPage from "./placeholder/PlaceholderPage.vue"

export { PlaceholderPage }

export function placeholder(pattern: string, title: string, options: Pick<RouteDef, "permission" | "layout" | "auth" | "crumbs"> = {}): RouteDef {
  return {
    pattern, title, ...options,
    render: () => h(PlaceholderPage, { title, bare: options.layout === "bare" }),
  }
}

export function records(path: string, title: string, record: string, permission: Permission): RouteDef[] {
  return [
    placeholder(path, title, { permission }),
    placeholder(`${path}/:id`, record, { permission, crumbs: () => [{ label: title, to: path }, { label: record }] }),
  ]
}
