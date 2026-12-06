/* The Overview dashboard's numbers, and its CSV report. (dashboard-overview.svelte draws them.) */
import { DAY, TODAY } from "./data"
import { currencyUnits, type ReportRow, sum } from "./dashboard-widgets"
import { can, inRange, me, type Period, range, type State } from "./store"

export function overviewData(state: State, period: Period) {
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
