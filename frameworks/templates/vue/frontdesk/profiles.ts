import { h } from "vue"

import type { RouteDef } from "./router"
import CompanyProfilePage from "./profiles/CompanyProfilePage.vue"
import TeamProfilePage from "./profiles/TeamProfilePage.vue"
import UserProfilePage from "./profiles/UserProfilePage.vue"
import WorkspaceProfilePage from "./profiles/WorkspaceProfilePage.vue"

export { userProfilePath } from "./profiles/profile-links"

export const profilesRoutes: RouteDef[] = [
  { pattern: "/profiles/user", title: "User profile", permission: "team:read", render: () => h(UserProfilePage) },
  {
    pattern: "/profiles/user/:id", title: "User profile", permission: "team:read",
    crumbs: () => [{ label: "Team profile", to: "/profiles/team" }, { label: "User profile" }],
    render: ({ params }) => h(UserProfilePage, { key: params.id, id: params.id }),
  },
  { pattern: "/profiles/company", title: "Company profile", permission: "team:read", render: () => h(WorkspaceProfilePage) },
  {
    pattern: "/profiles/company/:id", title: "Company profile", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: "/crm/companies" }, { label: "Company profile" }],
    render: ({ params }) => h(CompanyProfilePage, { key: params.id, id: params.id }),
  },
  { pattern: "/profiles/team", title: "Team profile", permission: "team:read", render: () => h(TeamProfilePage) },
]
