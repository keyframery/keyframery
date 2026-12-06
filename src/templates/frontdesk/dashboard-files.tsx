"use client"

import { FileArchive, FileImage, FileText, FileVideo, Files, HardDrive, Share2, Upload, type LucideIcon } from "lucide-react"

import type { ReactNode } from "react"

import { Meter, MeterIndicator, MeterTrack } from "@/components/ui/meter"

import { buckets, StandaloneDashboardHeader, usePeriod } from "./dashboard-projects"
import {
  change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RankedList, RecordLink,
  type ReportRow, SeriesChart, share, sum, useDashboardFormat,
} from "./dashboard-widgets"
import type { Language, WorkspaceFile } from "./data"
import { ago } from "./format"
import { useLanguage, useT, type Message } from "./i18n"
import { icon, pageStack, PersonAvatar } from "./kit"
import type { RouteDef } from "./router"
import { can, inRange, range, useStore, type Period, type State } from "./store"
import { counted, fill } from "./team-strings"

export const dashboardFilesRoutes: RouteDef[] = [
  { pattern: "/dashboards/files", title: "Files dashboard", permission: "files:read", render: () => <FilesDashboard /> },
]

/* Decimal units everywhere (1 GB = 1,000,000,000 bytes), so sizes, plan storage and labels agree. */
const GB = 1e9

type Kind = "documents" | "spreadsheets" | "images" | "videos" | "archives"
const KINDS: { id: Kind; label: Message; icon: LucideIcon }[] = [
  { id: "documents", label: "Documents", icon: FileText },
  { id: "spreadsheets", label: "Spreadsheets", icon: FileText },
  { id: "images", label: "Images", icon: FileImage },
  { id: "videos", label: "Videos", icon: FileVideo },
  { id: "archives", label: "Archives", icon: FileArchive },
]
function kindOf(file: WorkspaceFile): Kind {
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
  const locale = language === "ar" ? "ar" : language === "es" ? "es-ES" : "en-US"
  return new Intl.NumberFormat(locale, { style: "unit", unit: units[unit], unitDisplay: "short", maximumFractionDigits: n < 10 || unit >= 2 ? 1 : 0 }).format(n)
}

function filesData(state: State, period: Period) {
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
  const byProject: { projectId: string | null; name: string; value: number }[] = [
    ...state.projects.map((project) => ({ projectId: project.id, name: project.name, value: sum(state.files.filter((file) => file.projectId === project.id), (file) => file.size) })),
    { projectId: null, name: "", value: sum(state.files.filter((file) => !file.projectId || !state.projects.some((project) => project.id === file.projectId)), (file) => file.size) },
  ].filter((row) => row.value > 0).sort((a, b) => b.value - a.value)
  const series = buckets(period).map(([from, to]) => {
    const files = state.files.filter((file) => inRange(file.createdAt, [from, to]))
    return { from, files: files.length, size: sum(files, (file) => file.size) }
  })
  const recent = [...state.files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6)
  return { plan, used, quota, added, addedBefore, shared, byKind, byProject, series, recent }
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

function FilesDashboard() {
  const { state } = useStore()
  const t = useT()
  const language = useLanguage()
  const format = useDashboardFormat()
  const period = usePeriod()
  const data = filesData(state, period)
  const size = (n: number) => bytes(language, n)
  const stats = [
    { label: t("Storage used"), value: data.used, format: size, comparison: data.plan ? fill(t("{share} of {quota} on {plan}"), { share: format.percent(share(data.used, data.quota)), quota: size(data.quota), plan: data.plan.name }) : undefined, icon: HardDrive },
    { label: t("Files"), value: state.files.length, format: format.number, comparison: counted(t, state.folders.length, "In {count} folder", "In {count} folders"), icon: Files },
    { label: t("Files added"), value: data.added.length, format: format.number, delta: change(data.added.length, data.addedBefore.length), comparison: t("vs previous period"), icon: Upload },
    { label: t("Shared files"), value: data.shared.length, format: format.number, comparison: fill(t("{share} of all files"), { share: format.percent(share(data.shared.length, state.files.length)) }), icon: Share2 },
  ]

  return (
    <div className={pageStack}>
      <StandaloneDashboardHeader title={t("Files dashboard")} period={period} report={() => filesReport(state, period)} name="files" />
      <section aria-label={t("Files dashboard")} className={dashboardStack}>
        <Metrics label={t("File metrics")} items={stats} />
        <div className={dashboardGrid}>
          <Panel title={t("Storage by type")} description={t("What takes up your space")} className="lg:col-span-2">
            <div className="flex flex-col gap-5">
              <Meter value={data.used} max={Math.max(1, data.quota)} aria-label={t("Storage used")} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-medium"><bdi>{size(data.used)}</bdi> <span className="font-normal text-muted-foreground">{fill(t("of {quota}"), { quota: size(data.quota) })}</span></span>
                  <span className="text-muted-foreground tabular-nums">{fill(t("{size} free"), { size: size(Math.max(0, data.quota - data.used)) })}</span>
                </div>
                <MeterTrack className="h-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
              </Meter>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {data.byKind.map((kind) => (
                  <li key={kind.id} className="flex min-w-0 flex-col gap-1 rounded-[10px] p-3 shadow-[inset_0_0_0_1px_var(--border)]">
                    <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground"><kind.icon {...icon} className="size-3.5" />{t(kind.label)}</span>
                    <bdi className="text-[16px] font-semibold tabular-nums">{size(kind.size)}</bdi>
                    <span className="text-[12px] text-muted-foreground">{counted(t, kind.files, "{count} file", "{count} files")}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
          <Panel title={t("Share of storage")} description={t("By file type")}>
            <MixChart title={t("Storage used")} items={data.byKind.map((kind) => ({ label: t(kind.label), value: kind.size }))} format={size} />
          </Panel>
        </div>
        <div className={dashboardGrid}>
          <Panel title={t("Uploads")} description={period === 7 ? t("Files added each day") : t("Files added each week")} className="lg:col-span-2">
            <SeriesChart
              title={t("Uploads")}
              type="bar"
              data={data.series.map((row) => ({ period: format.day(row.from), files: row.files }))}
              config={{ files: { label: t("Files added"), color: "var(--chart-1)" } }}
              formatValue={format.number}
            />
          </Panel>
          <Panel title={t("Storage by project")} description={t("Largest projects first")} action={<PanelLink to="/projects">{t("All projects")}</PanelLink>}>
            <RankedList items={data.byProject.map((row) => ({ label: row.projectId ? row.name : t("No project"), value: row.value }))} total={data.used} format={size} />
          </Panel>
        </div>
        <div className="grid gap-[var(--fd-gap)] lg:grid-cols-2">
          <Panel title={t("Recently changed")} action={<PanelLink to="/files">{t("All files")}</PanelLink>}>
            <FileList files={data.recent} detail={(file) => <>{state.team.find((member) => member.id === file.ownerId)?.name} · <bdi>{ago(file.updatedAt, language)}</bdi></>} />
          </Panel>
          <Panel title={t("Shared with teammates")} description={counted(t, data.shared.length, "{count} file shared", "{count} files shared")}>
            {data.shared.length ? (
              <FileList
                files={[...data.shared].sort((a, b) => b.sharedWith.length - a.sharedWith.length).slice(0, 6)}
                detail={(file) => counted(t, file.sharedWith.length, "Shared with {count} person", "Shared with {count} people")}
                people={(file) => file.sharedWith.map((entry) => state.team.find((member) => member.id === entry.memberId)).filter((member) => !!member)}
              />
            ) : <NoRecords>{t("No files are shared yet.")}</NoRecords>}
          </Panel>
        </div>
      </section>
    </div>
  )
}

function FileList({ files, detail, people }: {
  files: WorkspaceFile[]
  detail: (file: WorkspaceFile) => ReactNode
  people?: (file: WorkspaceFile) => { id: string; name: string; avatar?: string }[]
}) {
  const language = useLanguage()
  return (
    <ul className="divide-y divide-border">
      {files.map((file) => {
        const Kind = KINDS.find((kind) => kind.id === kindOf(file))!.icon
        const avatars = people?.(file) ?? []
        return (
          <li key={file.id} className="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted"><Kind {...icon} /></span>
            <div className="min-w-0 flex-1">
              <RecordLink to={`/files/${encodeURIComponent(file.id)}`}>{file.name}</RecordLink>
              <p className="truncate text-[12px] text-muted-foreground">{detail(file)}</p>
            </div>
            {avatars.length > 0 ? (
              <span className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse">{avatars.slice(0, 3).map((member) => <span key={member.id} className="rounded-full ring-2 ring-card"><PersonAvatar person={member} /></span>)}</span>
            ) : <bdi className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{bytes(language, file.size)}</bdi>}
          </li>
        )
      })}
    </ul>
  )
}
