import type { Permission } from "./data"
import PlaceholderPage from "./placeholder-page.svelte"
import { page, type RouteDef } from "./router.svelte"

export { PlaceholderPage }

export function placeholder(pattern: string, title: string, options: Pick<RouteDef, "permission" | "layout" | "auth" | "crumbs"> = {}): RouteDef {
  return {
    pattern, title, ...options, deferred: true,
    render: page(PlaceholderPage, () => ({ title, bare: options.layout === "bare" }), () => pattern),
  }
}

export function records(path: string, title: string, record: string, permission: Permission): RouteDef[] {
  return [
    placeholder(path, title, { permission }),
    placeholder(`${path}/:id`, record, { permission, crumbs: () => [{ label: title, to: path }, { label: record }] }),
  ]
}
