import { page, type RouteDef } from "./router.svelte"
import UserDetail from "./user-detail.svelte"
import UserEditor from "./user-editor.svelte"
import Users from "./users.svelte"
import { userPath, usersPath } from "./users-paths"

const usersCrumb = { label: "Users", to: usersPath }

export const usersRoutes: RouteDef[] = [
  { pattern: `${usersPath}/new`, title: "Create user", permission: "team:write", crumbs: () => [usersCrumb, { label: "Create user" }], render: page(UserEditor, undefined, () => "new") },
  { pattern: `${usersPath}/:id/edit`, title: "Edit user", permission: "team:write", crumbs: ({ params }) => [usersCrumb, { label: "User", to: userPath(params.id) }, { label: "Edit user" }], render: page(UserEditor, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
  { pattern: usersPath, title: "Users", permission: "team:read", render: page(Users) },
  { pattern: `${usersPath}/:id`, title: "User", permission: "team:read", crumbs: () => [usersCrumb, { label: "User" }], render: page(UserDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
]
