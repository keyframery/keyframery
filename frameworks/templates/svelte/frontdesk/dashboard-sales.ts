import { TODAY } from "./data"
import { currencyUnits, type ReportRow, share, sum } from "./dashboard-widgets"
import { can, inRange, type Period, range, type State } from "./store"

export function salesData(state: State, period: Period) {
  const showTeam = can(state, "team:read")
  const team = showTeam ? state.team : []
  const stageOf = new Map(state.dealStages.map((stage) => [stage.id, stage.kind]))
  const current = range(period)
  const previous = range(period, 1)
  const open = state.deals.filter((deal) => stageOf.get(deal.stageId) === "open")
  const closed = state.deals.filter((deal) => deal.closedAt && inRange(deal.closedAt, current))
  const closedBefore = state.deals.filter((deal) => deal.closedAt && inRange(deal.closedAt, previous))
  const won = closed.filter((deal) => stageOf.get(deal.stageId) === "won")
  const wonBefore = closedBefore.filter((deal) => stageOf.get(deal.stageId) === "won")
  const stages = state.dealStages.filter((stage) => stage.kind === "open").map((stage) => {
    const deals = open.filter((deal) => deal.stageId === stage.id)
    return { ...stage, deals: deals.length, total: sum(deals, (deal) => deal.value) }
  })

  const today = new Date(TODAY)
  const ends = Array.from({ length: 4 }, (_, i) => Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + i, 1))
  const forecast = ends.slice(0, 3).map((month, index) => {
    const row = open.filter((deal) => inRange(deal.expectedCloseAt, [Math.max(TODAY, month), ends[index + 1]]))
    return { month, weighted: sum(row, (deal) => Math.round(deal.value * deal.probability / 100)), total: sum(row, (deal) => deal.value) }
  })
  const leaders = team.map((member) => {
    const deals = won.filter((deal) => deal.ownerId === member.id)
    return { member, won: deals.length, total: sum(deals, (deal) => deal.value) }
  }).filter(({ won }) => won > 0).sort((a, b) => b.total - a.total)
  const activities = state.activities.filter((item) => inRange(item.createdAt, current)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return {
    stages, leaders, activities, forecast, showTeam, team,
    pipeline: sum(open, (deal) => deal.value),
    booked: sum(won, (deal) => deal.value),
    bookedBefore: sum(wonBefore, (deal) => deal.value),
    winRate: share(won.length, closed.length),
    winRateBefore: share(wonBefore.length, closedBefore.length),
    weightedForecast: sum(forecast, (row) => row.weighted),
  }
}

export function salesReport(state: State, period: Period): ReportRow[] {
  if (!can(state, "crm:read")) return []
  const data = salesData(state, period)
  return [
    ["Sales metrics", "Open pipeline", "", currencyUnits(data.pipeline), "USD"],
    ["Sales metrics", "Closed-won value", "", currencyUnits(data.booked), "USD"],
    ["Sales metrics", "Win rate", "", (data.winRate * 100).toFixed(2), "%"],
    ["Sales metrics", "Weighted forecast", "", currencyUnits(data.weightedForecast), "USD"],
    ...data.stages.flatMap((stage): ReportRow[] => [
      ["Deals by stage", "Deals", stage.name, stage.deals, "deals"],
      ["Deals by stage", "Open value", stage.name, currencyUnits(stage.total), "USD"],
    ]),
    ...data.forecast.flatMap((row): ReportRow[] => {
      const name = new Date(row.month).toISOString().slice(0, 7)
      return [
        ["Forecast", "Weighted value", name, currencyUnits(row.weighted), "USD"],
        ["Forecast", "Unweighted value", name, currencyUnits(row.total), "USD"],
      ]
    }),
    ...data.leaders.flatMap((row): ReportRow[] => [
      ["Sales leaderboard", "Closed-won value", row.member.name, currencyUnits(row.total), "USD"],
      ["Sales leaderboard", "Deals won", row.member.name, row.won, "deals"],
    ]),
    ...data.activities.map((entry): ReportRow => ["Recent activities", entry.type, entry.title, entry.createdAt, "UTC"]),
  ]
}
