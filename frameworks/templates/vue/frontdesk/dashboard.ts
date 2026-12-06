export { default as Dashboard } from "./dashboard/Dashboard.vue"

export const DASHBOARDS = [
  { id: "overview", label: "Overview", path: "/" },
  { id: "analytics", label: "Analytics", path: "/dashboards/analytics" },
  { id: "sales", label: "CRM / Sales", path: "/dashboards/sales" },
  { id: "revenue", label: "Revenue", path: "/dashboards/revenue" },
] as const

export type DashboardView = typeof DASHBOARDS[number]["id"]
