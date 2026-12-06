import { page, type RouteDef } from "./router.svelte"
import RoleDetail from "./role-detail.svelte"
import Roles from "./roles.svelte"
import { rolesPath, rolesTitle } from "./roles-paths"

export const rolesRoutes: RouteDef[] = [
  { pattern: rolesPath, title: rolesTitle, permission: "team:read", render: page(Roles) },
  { pattern: `${rolesPath}/:id`, title: "Role", permission: "team:read",
    crumbs: () => [{ label: rolesTitle, to: rolesPath }, { label: "Role" }],
    render: page(RoleDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
]
