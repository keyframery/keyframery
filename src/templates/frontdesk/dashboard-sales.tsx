"use client"

import { usePart } from "@ui-sdk/react/primitive"
import { Activity, BanknoteArrowUp, CalendarDays, ChartNoAxesCombined, FileText, Phone, Trophy } from "lucide-react"

import { chart } from "@/components/core/chart"
import { ChartBar, ChartTick } from "@/components/primitives/chart"
import { ChartCursor, ChartGrid, ChartMarks, ChartXAxis } from "@/components/ui/chart"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"

import { TODAY } from "./data"
import { change, currencyUnits, dashboardGrid, dashboardStack, DashboardChartPlot, DashboardChartTooltip, Metrics, NoRecords, Panel, PanelLink, RecordLink, type ReportRow, SeriesChart, share, sum, useDashboardFormat } from "./dashboard-widgets"
import { translate, useT } from "./i18n"
import { icon, PersonAvatar } from "./kit"
import { can, inRange, type Period, range, type State, useStore } from "./store"

function salesData(state: State, period: Period) {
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
  const leaders = state.team.map((member) => {
    const deals = won.filter((deal) => deal.ownerId === member.id)
    return { member, won: deals.length, total: sum(deals, (deal) => deal.value) }
  }).filter(({ won }) => won > 0).sort((a, b) => b.total - a.total)
  const activities = state.activities.filter((item) => inRange(item.createdAt, current)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return {
    stages, leaders, activities, forecast,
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

const ACTIVITY = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  note: { label: "Note", icon: FileText },
} as const

export function SalesDashboard({ period }: { period: Period }) {
  const t = useT()
  const { state } = useStore()
  const format = useDashboardFormat()
  const data = salesData(state, period)
  const stats = [
    { label: t("Open pipeline"), value: data.pipeline, format: format.money, comparison: t("Current open deals"), icon: ChartNoAxesCombined },
    { label: t("Win rate"), value: data.winRate, format: format.percent, delta: change(data.winRate, data.winRateBefore), comparison: t("vs previous period"), icon: Trophy },
    { label: t("Closed-won value"), value: data.booked, format: format.money, delta: change(data.booked, data.bookedBefore), comparison: t("vs previous period"), icon: BanknoteArrowUp },
    { label: t("Weighted forecast"), value: data.weightedForecast, format: format.money, comparison: t("Through the next two months"), icon: Activity },
  ]

  const stageLabelGutter = state.appearance.language === "ar" ? "mr-20 sm:mr-24" : "mr-12 sm:mr-16"

  return (
    <section aria-label={t("CRM / Sales")} className={dashboardStack}>
      <Metrics label={t("Sales metrics")} items={stats} />
      <div className={dashboardGrid}>
        <Panel title={t("Deals by stage")} description={t("Open pipeline by deal stage")} className="lg:col-span-2" action={<PanelLink to="/crm/deals">{t("All deals")}</PanelLink>}>
          <SeriesChart
            title={t("Deals by stage")}
            type="bar"
            orientation="horizontal"
            className="[--chart-height:12.5rem] sm:[--chart-height:15rem]"
            categoryGap={0.44}
            data={data.stages.map((stage) => ({ period: translate(state.appearance.language, stage.name), total: stage.total }))}
            config={{ total: { label: t("Open value"), color: "var(--chart-1)" } }}
            formatValue={format.money}
            formatCategory={(label, index) => {
              const stage = data.stages[index]
              return stage ? `${label} · ${format.number(stage.deals)}` : label
            }}
            formatTick={state.appearance.language === "ar" ? (cents) => format.compact(cents / 100) : format.compactMoney}
          >
            <StageAxis />
            <DashboardChartPlot className={stageLabelGutter}>
              <ChartGrid />
              <ChartCursor />
              <ChartMarks>
                {(chart) => chart.barKeys.map((key, index) => {
                  const stage = data.stages[index]
                  if (!stage) return null
                  return (
                    <ChartBar key={key} value={key} className="bg-[color:var(--fd-stage-color)]!"
                      style={{ "--fd-stage-color": `color-mix(in oklab, var(--chart-1) ${55 + index * 15}%, var(--card))` } as React.CSSProperties}>
                      <bdi aria-hidden className="absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap text-xs font-medium tabular-nums">
                        {format.compactMoney(stage.total)}
                      </bdi>
                    </ChartBar>
                  )
                })}
              </ChartMarks>
              <DashboardChartTooltip />
            </DashboardChartPlot>
            <ChartXAxis className={stageLabelGutter} />
          </SeriesChart>
          <ul role="list" aria-label={t("Deal counts by stage")} className="sr-only">
            {data.stages.map((stage) => (
              <li key={stage.id}><bdi>{translate(state.appearance.language, stage.name)} · {format.number(stage.deals)}</bdi></li>
            ))}
          </ul>
        </Panel>
        <Panel title={t("Sales leaderboard")} description={t("Booked revenue by owner in this period")}>
          {data.leaders.length ? (
            <ol className="divide-y divide-border">
              {data.leaders.slice(0, 5).map(({ member, won, total }, index) => (
                <li key={member.id} className="grid grid-cols-[1rem_auto_minmax(0,1fr)_auto] items-center gap-2.5 py-3 first:pt-0 last:pb-0">
                  <span className="text-end text-[12px] text-muted-foreground tabular-nums">{format.number(index + 1)}</span>
                  <PersonAvatar person={member} />
                  <div className="min-w-0">
                    <span className="block truncate font-medium" title={member.name}>{member.name}</span>
                    <span className="text-[12px] text-muted-foreground tabular-nums">{format.number(won)} {t(won === 1 ? "deal won" : "deals won")}</span>
                  </div>
                  <span className="text-end font-medium tabular-nums">{format.money(total)}</span>
                </li>
              ))}
            </ol>
          ) : <NoRecords>{t("No deals were won in this period.")}</NoRecords>}
        </Panel>
      </div>
      <div className={dashboardGrid}>
        <Panel title={t("Sales forecast")} description={t("Open deals by close month, weighted by probability")} className="lg:col-span-2">
          <SeriesChart
            title={t("Sales forecast")}
            type="bar"
            data={data.forecast.map((row) => ({ ...row, period: format.month(row.month) }))}
            config={{ total: { label: t("Open value"), color: "var(--chart-2)" }, weighted: { label: t("Weighted value"), color: "var(--chart-1)" } }}
            formatValue={format.money}
            formatTick={format.compactMoney}
          />
        </Panel>
        <Panel title={t("Recent activities")} description={t("Calls, meetings and notes in this period")} action={<PanelLink to="/crm/activities">{t("All activities")}</PanelLink>}>
          {data.activities.length ? (
            <ul className="divide-y divide-border">
              {data.activities.slice(0, 5).map((entry) => {
                const kind = ACTIVITY[entry.type]
                const owner = state.team.find((member) => member.id === entry.ownerId)
                return (
                  <li key={entry.id}>
                    <Item className="px-0 py-2.5" size="sm">
                      <ItemMedia variant="icon" className="size-8"><kind.icon {...icon} /></ItemMedia>
                      <ItemContent className="min-w-0 gap-0.5">
                        <ItemTitle className="min-w-0"><RecordLink to={`/crm/activities/${entry.id}`}>{entry.title}</RecordLink></ItemTitle>
                        <ItemDescription className="text-[12px]">{t(kind.label)} · {format.day(entry.createdAt)}{owner ? ` · ${owner.name}` : ""}</ItemDescription>
                      </ItemContent>
                    </Item>
                  </li>
                )
              })}
            </ul>
          ) : <NoRecords>{t("No activities in this period.")}</NoRecords>}
        </Panel>
      </div>
    </section>
  )
}

/** Stage names stay in one text run so Arabic letters join and the deal count reads in order. */
function StageAxis() {
  return usePart(chart, "y-axis", {}, {
    className: "relative grid min-h-0 min-w-0 [grid-area:y] pr-3 text-end",
    children: ({ ticks }) => ticks.map(({ key, label }) => (
      <ChartTick key={key} axis="y" value={key} className="justify-self-end text-[11px] leading-[1.3] text-muted-foreground tabular-nums">
        <bdi>{label}</bdi>
      </ChartTick>
    )),
  }, "div")
}
