export { default as ProjectDate } from "./projects/ProjectDate.vue"
export { default as ProjectProgress } from "./projects/ProjectProgress.vue"
export { default as ProjectStatus } from "./projects/ProjectStatus.vue"

export const projectStatuses = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" } as const
export const projectPath = (id: string) => `/projects/${encodeURIComponent(id)}`
