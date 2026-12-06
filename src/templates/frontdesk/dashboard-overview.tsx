"use client"

import { CalendarDays, CircleDollarSign, ListChecks, Ticket, TrendingUp } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { DAY, TODAY } from "./data"
import { change, currencyUnits, dashboardGrid, dashboardStack, type Metric, Metrics, NoRecords, Panel, PanelLink, RecordLink, type ReportRow, SeriesChart, sum, useDashboardFormat } from "./dashboard-widgets"
import { useT } from "./i18n"
import { icon } from "./kit"
import { can, inRange, me, type Period, range, type State, useStore } from "./store"

function overviewData(state: State, period: Period) {
  const member = me(state)
  const current = range(period)
  const previous = range(period, 1)
  const stages = new Map(state.dealStages.map((stage) => [stage.id, stage.kind]))
  const deals = state.deals.filter((item) => inRange(item.createdAt, current))
  const before = state.deals.filter((item) => inRange(item.createdAt, previous))
  const dayCount = period === 90 ? 7 : period === 30 ? 3 : 1
  const buckets = Array.from({ length: Math.ceil(period / dayCount) }, (_, i) => {
    const start = current[0] + i * dayCount * DAY
    const rows = deals.filter((deal) => inRange(deal.createdAt, [start, start + dayCount * DAY]))
    return {
      day: start,
      amount: sum(rows, (deal) => deal.value),
      open: sum(rows.filter((deal) => stages.get(deal.stageId) === "open"), (deal) => deal.value),
      won: sum(rows.filter((deal) => stages.get(deal.stageId) === "won"), (deal) => deal.value),
      lost: sum(rows.filter((deal) => stages.get(deal.stageId) === "lost"), (deal) => deal.value),
    }
  })
  const activeSubscriptions = state.subscriptions.filter(({ status }) => status === "active")
  const mrr = sum(activeSubscriptions, (subscription) => subscription.mrr)
  const snapshots = [...state.mrrHistory].sort((a, b) => a.month.localeCompare(b.month)).slice(-6)
  const history = snapshots.map((row, i) => i === snapshots.length - 1 ? { ...row, mrr } : row)
  const tasks = state.tasks.filter((task) => member && task.assigneeIds.includes(member.id)).sort((a, b) =>
    Number(a.status === "done") - Number(b.status === "done") || (a.dueAt ?? "~").localeCompare(b.dueAt ?? "~"),
  )
  const meetings = state.events.filter((event) => member && event.attendeeIds.includes(member.id) && Date.parse(event.start) < TODAY + DAY && Date.parse(event.end) > TODAY)
    .sort((a, b) => a.start.localeCompare(b.start))
  const tickets = state.tickets.filter((ticket) => ticket.status === "open" || ticket.status === "pending")
    .sort((a, b) => a.slaDueAt.localeCompare(b.slaDueAt))
  const openTasks = tasks.filter((task) => task.status !== "done")
  const taskBuckets = [0, 0, 0, 0]
  for (const task of openTasks) {
    const due = task.dueAt ? Date.parse(task.dueAt) : Infinity
    const bucket = due < TODAY ? 0 : due < TODAY + DAY ? 1 : due < TODAY + 8 * DAY ? 2 : 3
    taskBuckets[bucket] += 1
  }
  const daily = Array.from({ length: period }, (_, i) => {
    const day = current[0] + i * DAY
    const bounds: [number, number] = [day, day + DAY]
    return {
      day,
      ticketsOpened: state.tickets.filter((ticket) => inRange(ticket.createdAt, bounds)).length,
    }
  })
  return {
    deals, before, buckets, daily, history, tasks, meetings, tickets, activeSubscriptions, mrr,
    pipeline: sum(deals, ({ value }) => value),
    remaining: openTasks.length, taskBuckets,
  }
}

export function overviewReport(state: State, period: Period): ReportRow[] {
  const data = overviewData(state, period)
  return [
    ...(can(state, "crm:read") ? [
      ["Pipeline", "Pipeline created", "", currencyUnits(data.pipeline), "USD"] as ReportRow,
      ...data.deals.map((deal): ReportRow => ["Pipeline", "Deal value", deal.name, currencyUnits(deal.value), "USD"]),
    ] : []),
    ...(can(state, "billing:read") ? [
      ["Revenue", "Current MRR", "", currencyUnits(data.mrr), "USD"] as ReportRow,
      ["Revenue", "Active subscriptions", "", data.activeSubscriptions.length, "subscriptions"] as ReportRow,
      ...data.history.map(({ month, mrr }): ReportRow => ["Six-month MRR trend", "Monthly recurring revenue", month.slice(0, 7), currencyUnits(mrr), "USD"]),
    ] : []),
    ...(can(state, "tasks:read") ? data.tasks.map((task): ReportRow => ["My tasks", "Task status", task.title, task.status, ""]) : []),
    ...(can(state, "calendar:read") ? data.meetings.map((event): ReportRow => ["Meetings today", "Starts at", event.title, event.start, "UTC"]) : []),
    ...(can(state, "support:read") ? data.tickets.map((ticket): ReportRow => ["Open tickets", "Status", `#${ticket.number} · ${ticket.subject}`, ticket.status, ""]) : []),
  ]
}

export function OverviewDashboard({ period }: { period: Period }) {
  const t = useT()
  const { state, actions } = useStore()
  const format = useDashboardFormat()
  const data = overviewData(state, period)
  const crm = can(state, "crm:read")
  const billing = can(state, "billing:read")
  const tasks = can(state, "tasks:read")
  const taskWrite = can(state, "tasks:write")
  const calendar = can(state, "calendar:read")
  const support = can(state, "support:read")
  const projectNames = new Map(can(state, "projects:read") ? state.projects.map((project) => [project.id, project.name]) : [])
  const stages = data.buckets.map((bucket) => format.day(bucket.day))
  const months = data.history.map((row) => format.month(row.month))
  const days = data.daily.map((row) => format.day(row.day))
  const stats: Metric[] = []
  if (crm) stats.push({
    label: t("Pipeline created"), value: data.pipeline, format: format.money, icon: TrendingUp,
    delta: change(data.pipeline, sum(data.before, ({ value }) => value)), comparison: t("vs previous period"),
    series: { labels: stages, data: data.buckets.map(({ amount }) => amount) },
  })
  if (billing) stats.push({
    label: t("Monthly recurring revenue"), value: data.mrr, format: format.money, icon: CircleDollarSign,
    delta: change(data.mrr, data.history.at(-2)?.mrr ?? 0), comparison: t("vs prior month"),
    series: { labels: months, data: data.history.map(({ mrr }) => mrr) },
  })
  if (tasks) stats.push({
    label: t("My open tasks"), value: data.remaining, format: format.number, icon: ListChecks, comparison: t("Assigned to you"),
    series: {
      type: "bar", label: t("Open tasks by due date"),
      labels: [t("Overdue"), t("Today"), t("Next 7 days"), t("Later or undated")], data: data.taskBuckets,
    },
  })
  if (support) stats.push({
    label: t("Open tickets"), value: data.tickets.length, format: format.number, icon: Ticket, comparison: t("Open and pending"),
    series: { label: t("Tickets opened per day"), labels: days, data: data.daily.map(({ ticketsOpened }) => ticketsOpened) },
  })

  return (
    <section aria-label={t("Overview")} className={dashboardStack}>
      {stats.length > 0 && <Metrics label={t("Workspace metrics")} items={stats} />}
      {!stats.length && !calendar && (
        <Panel title={t("Today")} description={format.today(TODAY)}>
          <NoRecords>{t("No workspace widgets are available for your role.")}</NoRecords>
        </Panel>
      )}
      {(crm || billing) && <div className={crm && billing ? dashboardGrid : "grid"}>
        {crm && (
          <Panel title={t("New deal value")} description={t("Deals created in the reporting period")} className={billing ? "lg:col-span-2" : ""}>
            <SeriesChart
              title={t("New deal value")}
              type="bar"
              stacked
              className="[--chart-height:14rem] sm:[--chart-height:16.75rem]"
              data={data.buckets.map((bucket, i) => ({ period: stages[i], open: bucket.open, won: bucket.won, lost: bucket.lost }))}
              config={{
                open: { label: t("Open"), color: "color-mix(in oklab, var(--chart-1) 46%, var(--card))" },
                won: { label: t("Won"), color: "var(--chart-1)" },
                lost: { label: t("Lost"), color: "var(--chart-4)" },
              }}
              formatValue={format.money}
              formatTick={format.compactMoney}
            />
          </Panel>
        )}
        {billing && (
          <Panel title={t("Recurring revenue trend")} description={t("Six months of subscriptions")}>
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
              <span className="text-muted-foreground">{t("Active subscriptions")}</span>
              <span className="font-semibold tabular-nums">{format.number(data.activeSubscriptions.length)}</span>
            </div>
            <div className="mt-4">
              {data.history.length ? <SeriesChart
                title={t("Recurring revenue trend")}
                type="line"
                curve="smooth"
                data={data.history.map((row, i) => ({ period: months[i], mrr: row.mrr }))}
                config={{ mrr: { label: t("Monthly recurring revenue"), color: "var(--chart-1)" } }}
                formatValue={format.money}
                formatTick={format.compactMoney}
                className="[--chart-height:12.5rem] sm:[--chart-height:14.25rem]"
              /> : <NoRecords>{t("No data in this period.")}</NoRecords>}
            </div>
          </Panel>
        )}
      </div>}
      {(calendar || tasks) && (
        <section className="flex flex-col gap-3 pt-2" aria-label={t("Today")}>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-[17px] font-semibold tracking-tight">{t("Today")}</h2>
            <p className="text-[13px] text-muted-foreground">{format.today(TODAY)}</p>
          </div>
          <div className={`grid gap-[var(--fd-gap)] ${tasks && calendar ? "lg:grid-cols-2" : ""}`}>
            {tasks && (
              <Panel title={t("My tasks")} action={<PanelLink to="/tasks">{t("All tasks")}</PanelLink>}>
                {data.tasks.length ? (
                  <ul className="divide-y divide-border">
                    {data.tasks.slice(0, 5).map((task) => {
                      const done = task.status === "done"
                      const project = task.projectId ? projectNames.get(task.projectId) : undefined
                      return (
                        <li key={task.id} className="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                          {taskWrite && <Checkbox
                            aria-label={`${t(done ? "Reopen task" : "Complete task")}: ${task.title}${project ? ` · ${project}` : ""}`}
                            checked={done}
                            data-agent-confirm={done ? `Reopens task “${task.title}”` : `Completes task “${task.title}”`}
                            onCheckedChange={(next) => actions.setTaskCompleted(task.id, next === true)}
                          />}
                          <div className="min-w-0 flex-1">
                            <RecordLink to={`/tasks/${task.id}`}>{task.title}</RecordLink>
                            {project && <p className="truncate text-[12px] text-muted-foreground">{project}</p>}
                          </div>
                          {task.dueAt && <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{format.day(task.dueAt)}</span>}
                        </li>
                      )
                    })}
                  </ul>
                ) : <NoRecords>{t("No tasks assigned to you.")}</NoRecords>}
              </Panel>
            )}
            {calendar && (
              <Panel title={t("Meetings")} action={<PanelLink to="/calendar">{t("Calendar")}</PanelLink>}>
                {data.meetings.length ? (
                  <ul className="divide-y divide-border">
                    {data.meetings.slice(0, 5).map((event) => (
                      <li key={event.id}>
                        <Item className="px-0 py-2.5" size="sm">
                          <ItemMedia variant="icon" className="size-8"><CalendarDays {...icon} /></ItemMedia>
                          <ItemContent className="min-w-0 gap-0.5">
                            <ItemTitle className="min-w-0"><RecordLink to={`/calendar/${event.id}`}>{event.title}</RecordLink></ItemTitle>
                            <ItemDescription className="text-[12px] tabular-nums">{event.allDay ? t("All day") : `${format.time(event.start)} – ${format.time(event.end)}`}</ItemDescription>
                          </ItemContent>
                        </Item>
                      </li>
                    ))}
                  </ul>
                ) : <NoRecords>{t("No meetings on your calendar today.")}</NoRecords>}
              </Panel>
            )}
          </div>
        </section>
      )}
      {support && (
        <Panel title={t("Open tickets")} description={t("Awaiting action, in order of response deadline")} action={<PanelLink to="/support/tickets">{t("All tickets")}</PanelLink>}>
          {data.tickets.length ? (
            <Table aria-label={t("Open tickets")} className="w-full table-fixed [--table-padding:0.35rem] sm:[--table-padding:0.75rem]">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-start">{t("Ticket")}</TableHead>
                  <TableHead className="w-24 text-end">{t("Status")}</TableHead>
                  <TableHead className="hidden w-24 text-end sm:table-cell">{t("Response due")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.tickets.slice(0, 5).map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell><RecordLink to={`/support/tickets/${ticket.id}`}><span className="me-2 text-muted-foreground tabular-nums">#{ticket.number}</span>{ticket.subject}</RecordLink></TableCell>
                    <TableCell className="text-end"><Badge variant={ticket.status === "open" ? "outline" : "secondary"}>{t(ticket.status === "open" ? "Open" : "Pending")}</Badge></TableCell>
                    <TableCell className="hidden text-end text-muted-foreground sm:table-cell">{format.day(ticket.slaDueAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <NoRecords>{t("No tickets are waiting for a response.")}</NoRecords>}
        </Panel>
      )}
    </section>
  )
}
