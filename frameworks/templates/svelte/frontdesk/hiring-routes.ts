import Candidate from "./hiring-candidate.svelte"
import JobEditor from "./hiring-editor.svelte"
import Job from "./hiring-job.svelte"
import { hiringPath, jobPath } from "./hiring-kit"
import Hiring from "./hiring.svelte"
import { page, type RouteDef } from "./router.svelte"

const hiringCrumb = { label: "Hiring", to: hiringPath }

export const hiringRoutes: RouteDef[] = [
  { pattern: hiringPath, title: "Hiring", permission: "hiring:read", render: page(Hiring) },
  { pattern: `${hiringPath}/new`, title: "Create job", permission: "hiring:write",
    crumbs: () => [hiringCrumb, { label: "Create job" }], render: page(JobEditor, undefined, () => "new") },
  { pattern: `${hiringPath}/candidates/:id`, title: "Candidate", permission: "hiring:read",
    crumbs: () => [{ label: "Hiring", to: `${hiringPath}?view=pipeline` }, { label: "Candidate" }],
    render: page(Candidate, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
  { pattern: `${hiringPath}/:id/edit`, title: "Edit job", permission: "hiring:write",
    crumbs: ({ params }) => [hiringCrumb, { label: "Job", to: jobPath(params.id) }, { label: "Edit job" }],
    render: page(JobEditor, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
  { pattern: `${hiringPath}/:id`, title: "Job", permission: "hiring:read",
    crumbs: () => [hiringCrumb, { label: "Job" }], render: page(Job, ({ params }) => ({ id: params.id }), ({ params }) => params.id) },
]
