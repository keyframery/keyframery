import { h } from "vue"

import type { RouteDef } from "./router"
import UserEditorPage from "./team/UserEditorPage.vue"
import UserPage from "./team/UserPage.vue"
import UsersPage from "./team/UsersPage.vue"

const usersPath = "/team/users"

export const usersRoutes: RouteDef[] = [
  { pattern: `${usersPath}/new`, title: "Create user", permission: "team:write", crumbs: () => [{ label: "Users", to: usersPath }, { label: "Create user" }], render: () => h(UserEditorPage, { key: "new" }) },
  { pattern: `${usersPath}/:id/edit`, title: "Edit user", permission: "team:write", crumbs: ({ params }) => [{ label: "Users", to: usersPath }, { label: "User", to: `${usersPath}/${params.id}` }, { label: "Edit user" }], render: ({ params }) => h(UserEditorPage, { id: params.id, key: params.id }) },
  { pattern: usersPath, title: "Users", permission: "team:read", render: () => h(UsersPage) },
  { pattern: `${usersPath}/:id`, title: "User", permission: "team:read", crumbs: () => [{ label: "Users", to: usersPath }, { label: "User" }], render: ({ params }) => h(UserPage, { id: params.id, key: params.id }) },
]
