import UserProfile from "./profile-user.svelte"
import WorkspaceProfile from "./profile-workspace.svelte"
import CompanyProfile from "./profile-company.svelte"
import TeamProfile from "./profile-team.svelte"
import { page, type RouteDef } from "./router.svelte"

export const profilesRoutes: RouteDef[] = [
  { pattern: "/profiles/user", title: "User profile", permission: "team:read", render: page(UserProfile) },
  {
    pattern: "/profiles/user/:id", title: "User profile", permission: "team:read",
    crumbs: () => [{ label: "Team profile", to: "/profiles/team" }, { label: "User profile" }],
    render: page(UserProfile, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
  { pattern: "/profiles/company", title: "Company profile", permission: "team:read", render: page(WorkspaceProfile) },
  {
    pattern: "/profiles/company/:id", title: "Company profile", permission: "crm:read",
    crumbs: () => [{ label: "Companies", to: "/crm/companies" }, { label: "Company profile" }],
    render: page(CompanyProfile, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
  { pattern: "/profiles/team", title: "Team profile", permission: "team:read", render: page(TeamProfile) },
]
