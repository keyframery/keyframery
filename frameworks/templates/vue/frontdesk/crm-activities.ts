import { h } from "vue"

import type { RouteDef } from "./router"
import ActivitiesPage from "./crm/ActivitiesPage.vue"
import ActivityPage from "./crm/ActivityPage.vue"

const path = "/crm/activities"
export const crmActivitiesRoutes: RouteDef[] = [
  { pattern: path, title: "Activities", permission: "crm:read", render: () => h(ActivitiesPage) },
  {
    pattern: path + "/:id", title: "Activity", permission: "crm:read",
    crumbs: () => [{ label: "Activities", to: path }, { label: "Activity" }],
    render: ({ params }) => h(ActivityPage, { key: params.id, id: params.id }),
  },
]
