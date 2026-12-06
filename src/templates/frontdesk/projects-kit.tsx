"use client"

import { Badge } from "@/components/ui/badge"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress"

import type { Project, Task } from "./data"
import { localeForLanguage } from "./format"
import { useLanguage } from "./i18n"
import { useProjectsT } from "./projects-strings"

export const projectStatuses = { planning: "Planning", active: "Active", "on-hold": "On hold", complete: "Complete" } as const
export const projectPath = (id: string) => `/projects/${encodeURIComponent(id)}`

export function ProjectStatus({ status }: { status: Project["status"] }) {
  const t = useProjectsT()
  return (
    <Badge
      variant={status === "complete" ? "success" : status === "planning" ? "outline" : "secondary"}
      className={status === "active"
        ? "[--badge-face:color-mix(in_oklab,var(--chart-1)_12%,var(--card))]"
        : status === "on-hold" ? "[--badge-face:color-mix(in_oklab,var(--chart-4)_14%,var(--card))]" : undefined}
    >
      {t(projectStatuses[status])}
    </Badge>
  )
}

export function ProjectDate({ value }: { value: string }) {
  const language = useLanguage()
  return <time dateTime={value}>{new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value))}</time>
}

export function ProjectProgress({ tasks }: { tasks: Task[] }) {
  const t = useProjectsT()
  const language = useLanguage()
  const done = tasks.filter((task) => task.status === "done").length
  const value = tasks.length ? done / tasks.length : 0
  const percent = new Intl.NumberFormat(localeForLanguage(language), { style: "percent" }).format(value)
  return (
    <div className="flex items-center gap-3">
      <Progress
        value={Math.round(value * 100)}
        aria-label={t("Task progress")}
        locale={localeForLanguage(language)}
        className="min-w-12 flex-1 [--progress-fill:var(--chart-1)] [--progress-height:0.25rem]"
      >
        <ProgressTrack><ProgressIndicator /></ProgressTrack>
      </Progress>
      <bdi aria-hidden className="min-w-[4ch] text-end text-xs text-muted-foreground tabular-nums">{percent}</bdi>
    </div>
  )
}
