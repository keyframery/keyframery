import { h } from "vue"

import type { RouteDef } from "./router"
import CandidatePage from "./hiring/CandidatePage.vue"
import HiringPage from "./hiring/HiringPage.vue"
import JobFormPage from "./hiring/JobFormPage.vue"
import JobPage from "./hiring/JobPage.vue"
import { hiringPath, jobPath } from "./hiring/hiring-data"

export const hiringRoutes: RouteDef[] = [
  { pattern: hiringPath, title: "Hiring", permission: "hiring:read", render: () => h(HiringPage) },
  { pattern: `${hiringPath}/new`, title: "Create job", permission: "hiring:write",
    crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Create job" }], render: () => h(JobFormPage, { key: "new" }) },
  { pattern: `${hiringPath}/candidates/:id`, title: "Candidate", permission: "hiring:read",
    crumbs: () => [{ label: "Hiring", to: `${hiringPath}?view=pipeline` }, { label: "Candidate" }],
    render: ({ params }) => h(CandidatePage, { key: params.id, id: params.id }) },
  { pattern: `${hiringPath}/:id/edit`, title: "Edit job", permission: "hiring:write",
    crumbs: ({ params }) => [{ label: "Hiring", to: hiringPath }, { label: "Job", to: jobPath(params.id) }, { label: "Edit job" }],
    render: ({ params }) => h(JobFormPage, { key: params.id, id: params.id }) },
  { pattern: `${hiringPath}/:id`, title: "Job", permission: "hiring:read",
    crumbs: () => [{ label: "Hiring", to: hiringPath }, { label: "Job" }], render: ({ params }) => h(JobPage, { key: params.id, id: params.id }) },
]
