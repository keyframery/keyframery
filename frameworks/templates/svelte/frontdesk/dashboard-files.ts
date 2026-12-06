import { FileArchive, FileImage, FileText, FileVideo, type LucideIcon } from "@lucide/svelte"

import { buckets } from "./dashboard-projects"
import { sum, type ReportRow } from "./dashboard-widgets"
import type { Language, WorkspaceFile } from "./data"
import { localeForLanguage } from "./format"
import type { Message } from "./i18n"
import { can, inRange, range, type Period, type State } from "./store"

/* Decimal units everywhere (1 GB = 1,000,000,000 bytes), so sizes, plan storage and labels agree. */
const GB = 1e9

type Kind = "documents" | "spreadsheets" | "images" | "videos" | "archives"
export const KINDS: { id: Kind; label: Message; icon: LucideIcon }[] = [
  { id: "documents", label: "Documents", icon: FileText },
  { id: "spreadsheets", label: "Spreadsheets", icon: FileText },
  { id: "images", label: "Images", icon: FileImage },
  { id: "videos", label: "Videos", icon: FileVideo },
  { id: "archives", label: "Archives", icon: FileArchive },
]
export function kindOf(file: WorkspaceFile): Kind {
  if (file.type.startsWith("video/")) return "videos"
  if (file.type.startsWith("image/")) return "images"
  if (file.type.includes("zip")) return "archives"
  if (file.type.includes("csv") || file.type.includes("sheet") || file.type === "application/vnd.ms-excel" || /\.(xlsx?|csv|ods)$/i.test(file.name)) return "spreadsheets"
  return "documents"
}

/** Sizes in the reader's language, never below kilobytes: "0.3 kB", "39.2 MB". */
export function bytes(language: Language, value: number) {
  const units = ["kilobyte", "megabyte", "gigabyte", "terabyte"] as const
  let n = value / 1000
  let unit = 0
  while (n >= 1000 && unit < units.length - 1) { n /= 1000; unit++ }
  return new Intl.NumberFormat(localeForLanguage(language), { style: "unit", unit: units[unit], unitDisplay: "short", maximumFractionDigits: n < 10 || unit >= 2 ? 1 : 0 }).format(n)
}

export function filesData(state: State, period: Period) {
  const team = can(state, "team:read") ? state.team : []
  const current = range(period)
  const previous = range(period, 1)
  const plan = state.plans.find((row) => row.id === state.workspacePlanId)
  const used = sum(state.files, (file) => file.size)
  const quota = (plan?.storageGb ?? 0) * GB
  const added = state.files.filter((file) => inRange(file.createdAt, current))
  const addedBefore = state.files.filter((file) => inRange(file.createdAt, previous))
  const shared = state.files.filter((file) => file.sharedWith.length > 0)
  const byKind = KINDS.map((kind) => {
    const files = state.files.filter((file) => kindOf(file) === kind.id)
    return { ...kind, files: files.length, size: sum(files, (file) => file.size) }
  })
  const showProjects = can(state, "projects:read")
  const byProject: { projectId: string | null; name: string; value: number }[] = showProjects ? [
    ...state.projects.map((project) => ({ projectId: project.id, name: project.name, value: sum(state.files.filter((file) => file.projectId === project.id), (file) => file.size) })),
    { projectId: null, name: "", value: sum(state.files.filter((file) => !file.projectId || !state.projects.some((project) => project.id === file.projectId)), (file) => file.size) },
  ].filter((row) => row.value > 0).sort((a, b) => b.value - a.value) : []
  const series = buckets(period).map(([from, to]) => {
    const files = state.files.filter((file) => inRange(file.createdAt, [from, to]))
    return { from, files: files.length, size: sum(files, (file) => file.size) }
  })
  const recent = [...state.files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6)
  return { showProjects, team, plan, used, quota, added, addedBefore, shared, byKind, byProject, series, recent }
}

export function filesReport(state: State, period: Period): ReportRow[] {
  if (!can(state, "files:read")) return []
  const data = filesData(state, period)
  return [
    ["File metrics", "Storage used", "", data.used, "bytes"],
    ["File metrics", "Storage included", data.plan?.name ?? "", data.quota, "bytes"],
    ["File metrics", "Files", "", state.files.length, "files"],
    ["File metrics", "Files added", "", data.added.length, "files"],
    ["File metrics", "Shared files", "", data.shared.length, "files"],
    ...data.byKind.flatMap((kind): ReportRow[] => [["Storage by type", "Files", kind.label, kind.files, "files"], ["Storage by type", "Size", kind.label, kind.size, "bytes"]]),
    ...data.byProject.map((row): ReportRow => ["Storage by project", "Size", row.projectId ? row.name : "No project", row.value, "bytes"]),
    ...data.series.map((row): ReportRow => ["Uploads", "Files added", new Date(row.from).toISOString().slice(0, 10), row.files, "files"]),
  ]
}
