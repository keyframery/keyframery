import { h } from "vue"

import type { RouteDef } from "./router"
import RolePage from "./team/RolePage.vue"
import RolesPage from "./team/RolesPage.vue"

const rolesPath = "/team/roles"
const rolesTitle = "Roles & permissions"

export const rolesRoutes: RouteDef[] = [
  { pattern: rolesPath, title: rolesTitle, permission: "team:read", render: () => h(RolesPage) },
  { pattern: `${rolesPath}/:id`, title: "Role", permission: "team:read", crumbs: () => [{ label: rolesTitle, to: rolesPath }, { label: "Role" }], render: ({ params }) => h(RolePage, { key: params.id, id: params.id }) },
]
