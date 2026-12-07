import ActivitiesPage from "./crm-activities.svelte"
import { activitiesPath } from "./crm-activity"
import ActivityDetailPage from "./crm-activity-detail.svelte"
import { page, type RouteDef } from "./router.svelte"

export const crmActivitiesRoutes: RouteDef[] = [
  { pattern: activitiesPath, title: "Activities", permission: "crm:read", render: page(ActivitiesPage) },
  {
    pattern: `${activitiesPath}/:id`, title: "Activity", permission: "crm:read",
    crumbs: () => [{ label: "Activities", to: activitiesPath }, { label: "Activity" }],
    render: page(ActivityDetailPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
