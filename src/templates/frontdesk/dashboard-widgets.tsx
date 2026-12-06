"use client"

import { ArrowUpRight, type LucideIcon } from "lucide-react"
import { Children, cloneElement, Fragment, isValidElement, type ComponentProps, type ReactNode } from "react"

import { ChartPoint, ChartPoints, ChartTooltipItem, ChartTooltipLabel, ChartTooltipTotal, Roll as ChartRoll } from "@/components/primitives/chart"
import { SparklinePoints } from "@/components/primitives/sparkline"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Chart, ChartCenter, ChartCursor, ChartGrid, ChartLegend, ChartMarks, ChartPlot, ChartTooltip, ChartXAxis, ChartYAxis, type ChartConfig, type ChartProps } from "@/components/ui/chart"
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/ui/meter"
import { Sparkline, SparklinePlot } from "@/components/ui/sparkline"
import { Roll, Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/ui/stat"

import { fill, localeForLanguage } from "./format"
import { useT } from "./i18n"
import { icon, InlineLink } from "./kit"
import { linkProps, useRouter } from "./router"
import { useStore } from "./store"

export const dashboardStack = "flex flex-col gap-[var(--fd-gap)]"
export const dashboardGrid = "grid gap-[var(--fd-gap)] lg:grid-cols-3"

export const share = (part: number, total: number) => total > 0 ? part / total : 0
export const change = (value: number, previous: number) => previous ? (value - previous) / Math.abs(previous) : null
export const sum = <T,>(items: readonly T[], valueOf: (item: T) => number) => items.reduce((total, item) => total + valueOf(item), 0)

export function useDashboardFormat() {
  const language = useStore().state.appearance.language
  const locale = localeForLanguage(language)
  const format = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options).format
  const currency = { style: "currency", currency: "USD" } as const
  const money = format({ ...currency, maximumFractionDigits: 0 })
  const centsMoney = format(currency)
  const compactFormat = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(
    locale,
    { ...options, notation: "compact", maximumFractionDigits: 1 },
  ).format
  const compactMoney = compactFormat(currency)
  const date = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone: "UTC", calendar: "gregory", ...options })
    return (value: string | number) => formatter.format(new Date(value))
  }
  return {
    locale,
    number: format(),
    compact: compactFormat(),
    money: (cents: number) => money(cents / 100),
    exactMoney: (cents: number) => centsMoney(cents / 100),
    compactMoney: (cents: number) => compactMoney(cents / 100),
    percent: format({ style: "percent", maximumFractionDigits: 1 }),
    date: date({ day: "numeric", month: "short", year: "numeric" }),
    day: date({ day: "numeric", month: "short" }),
    today: date({ weekday: "long", month: "long", day: "numeric" }),
    time: date({ hour: "numeric", minute: "2-digit" }),
    month: date({ month: "short", year: "numeric" }),
  }
}

export type Metric = {
  label: string
  value: number
  format: (n: number) => string
  icon: LucideIcon
  delta?: number | null
  comparison?: string
  downIsGood?: boolean
  series?: { data: number[]; labels: string[]; label?: string; type?: "area" | "bar" }
}

export function Metrics({ label, items }: { label: string; items: Metric[] }) {
  const t = useT()
  const { percent } = useDashboardFormat()
  return (
    <StatGroup aria-label={label} style={{ "--stat-group-columns": Math.max(1, items.length) } as React.CSSProperties}>
      {items.map((item) => (
        <Stat key={item.label} label={item.label} value={item.value} formatValue={item.format} delta={item.delta} downIsGood={item.downIsGood}>
          <StatLabel className="whitespace-normal">{item.label}</StatLabel>
          <StatIcon className="-me-1 ms-auto rtl:mr-0 rtl:ml-0"><item.icon {...icon} /></StatIcon>
          <StatValue>{(point) => <bdi dir="ltr"><Roll text={point.text} /></bdi>}</StatValue>
          {item.delta != null && (
            <StatDelta>
              {(state) => <>
                <ArrowUpRight aria-hidden />
                <span className="sr-only">{state.trend === "up" ? t("Increase") : state.trend === "down" ? t("Decrease") : t("No change")} </span>
                <bdi dir="ltr"><Roll text={percent(Math.abs(item.delta ?? 0))} /></bdi>
              </>}
            </StatDelta>
          )}
          {item.comparison && <StatComparison className="whitespace-normal">{item.comparison}</StatComparison>}
          {item.series && (
            <StatChart>
              <DashboardSparkline series={item.series} label={item.series.label ?? item.label} formatValue={item.format} downIsGood={item.downIsGood} />
            </StatChart>
          )}
        </Stat>
      ))}
    </StatGroup>
  )
}

export function Panel({ title, description, action, children, className = "", contentClassName }: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <Card className={`min-w-0 ${className}`}>
      <CardHeader>
        <CardTitle render={<h2 />}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  )
}

export function RecordLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <InlineLink to={to} className="block max-w-full truncate text-start text-[13px]">
      <span className="block truncate">{children}</span>
    </InlineLink>
  )
}

export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  const router = useRouter()
  if (!router.canOpen(to)) return null
  return <Button size="sm" render={<a {...linkProps(router, to)} />}>{children}</Button>
}

export function NoRecords({ children }: { children: ReactNode }) {
  return <p className="py-4 text-[13px] text-muted-foreground">{children}</p>
}

/* Both plot components append their keyboard layer. Keep it and supply its label through the part props. */
type PlotPart = { children?: ReactNode; "aria-label"?: string; render?: (props: ComponentProps<"div">) => ReactNode }

function labelPlotPoints(
  children: ReactNode,
  part: typeof ChartPoints | typeof SparklinePoints,
  label: string,
  formatShare?: (value: number) => string,
): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<PlotPart>(child)) return child
    if (child.type === Fragment) return cloneElement(child, undefined, labelPlotPoints(child.props.children, part, label, formatShare))
    if (child.type !== part) return child
    if (!formatShare) return cloneElement(child, { "aria-label": label })
    return cloneElement(child, {
      "aria-label": label,
      render: ({ children, ...props }) => (
        <div {...props}>
          {Children.map(children, (point) => (
            isValidElement<PlotPart>(point) && point.type === ChartPoint ? cloneElement(point, {
              render: (attrs) => <div {...attrs} aria-label={attrs["aria-label"]?.replace(/([0-9.]+)%$/, (_, value: string) => formatShare(Number(value) / 100))} />,
            }) : point
          ))}
        </div>
      ),
    })
  })
}

function DashboardSparkline({ series, label, formatValue, downIsGood }: {
  series: NonNullable<Metric["series"]>
  label: string
  formatValue: Metric["format"]
  downIsGood?: boolean
}) {
  const t = useT()
  const { percent } = useDashboardFormat()
  return (
    <Sparkline type={series.type ?? "area"} data={series.data} labels={series.labels} label={label} aria-label={label} formatValue={formatValue} downIsGood={downIsGood}>
      {({ trend, change, empty }) => {
        const detail = empty ? t("No data in this period.") : trend === "flat" ? t("No change")
          : fill(t(trend === "up" ? "Up {percent}" : "Down {percent}"), { percent: percent(Math.abs(change)) })
        return <SparklinePlot render={({ children, ...props }) => (
          <div {...props}>{labelPlotPoints(children, SparklinePoints, `${label} · ${detail}`)}</div>
        )} />
      }}
    </Sparkline>
  )
}

export function DashboardChartPlot(props: ComponentProps<typeof ChartPlot>) {
  const t = useT()
  const { percent } = useDashboardFormat()
  return <ChartPlot {...props} render={({ children, ...plotProps }) => (
    <div {...plotProps}>{labelPlotPoints(children, ChartPoints, t("Data points"), t.language === "en" ? undefined : percent)}</div>
  )} />
}

export function DashboardChartTooltip() {
  const t = useT()
  return (
    <ChartTooltip>
      {({ title, rows, total }) => <>
        {title && <ChartTooltipLabel>{title}</ChartTooltipLabel>}
        {rows.map((row) => (
          <ChartTooltipItem key={row.key} value={row.key}>
            <span data-indicator="" />
            <span>{row.label}</span>
            <ChartRoll text={row.text} />
          </ChartTooltipItem>
        ))}
        {total && <ChartTooltipTotal><span>{t("Total")}</span><ChartRoll text={total.text} /></ChartTooltipTotal>}
      </>}
    </ChartTooltip>
  )
}

/* Chart measures its plot and thins the labels at narrow widths. */
export function SeriesChart({ title, data = [], formatTick, categoryKey = "period", config, children, ...props }: ChartProps & { title: string }) {
  const t = useT()
  const { compact } = useDashboardFormat()
  if (data.length === 0) return <NoRecords>{t("No data in this period.")}</NoRecords>
  return (
    <Chart
      aria-label={title}
      dir="ltr"
      categoryKey={categoryKey}
      config={{ ...config, [categoryKey]: config?.[categoryKey] ?? { label: t(categoryKey === "period" ? "Reporting period" : "Category") } }}
      className="[--chart-height:14rem] sm:[--chart-height:18rem]"
      data={data}
      formatTick={formatTick ?? compact}
      {...props}
    >
      {children ?? (({ series }) => <>
        {series.length > 1 && <ChartLegend aria-label={t("Series")} />}
        <ChartYAxis />
        <DashboardChartPlot>
          <ChartGrid />
          <ChartCursor />
          <ChartMarks />
          <DashboardChartTooltip />
        </DashboardChartPlot>
        <ChartXAxis />
      </>)}
    </Chart>
  )
}

export type RankedItem = { label: string; value: number }

export function RankedList({ items, total, format, top = 6 }: {
  items: RankedItem[]
  total: number
  format?: (n: number) => string
  top?: number
}) {
  const t = useT()
  const { number, percent, locale } = useDashboardFormat()
  const visible = items.slice(0, top)
  if (visible.length === 0) return <NoRecords>{t("No data in this period.")}</NoRecords>
  return (
    <ul className="flex flex-col gap-4">
      {visible.map(({ label, value }) => (
        <li key={label}>
          <Meter value={value} max={Math.max(1, total, value)} aria-label={label} locale={locale} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
            <MeterLabel className="truncate text-[13px] font-medium" title={label}><bdi>{label}</bdi></MeterLabel>
            <div className="flex items-baseline gap-2 text-[12px] tabular-nums">
              <span className="text-muted-foreground">{(format ?? number)(value)}</span>
              <span className="min-w-[2.5rem] text-end font-medium">{percent(share(value, total))}</span>
            </div>
            <MeterTrack className="col-span-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
          </Meter>
        </li>
      ))}
    </ul>
  )
}

export function MixChart({ title, items, format }: {
  title: string
  items: RankedItem[]
  format?: (n: number) => string
}) {
  const t = useT()
  const { number } = useDashboardFormat()
  const slices = items.filter(({ value }) => value > 0)
  if (!slices.length) return <NoRecords>{t("No data in this period.")}</NoRecords>
  const config: ChartConfig = { label: { label: t("Category") }, value: { label: title } }
  for (const [index, item] of slices.entries()) {
    config[item.label] = { label: item.label, color: `var(--chart-${index % 5 + 1})` }
  }
  return (
    <Chart aria-label={title} type="donut" data={slices.map((item) => ({ ...item }))} config={config} categoryKey="label" formatValue={format ?? number} className="[--chart-height:13rem]">
      <ChartLegend aria-label={t("Series")} />
      <DashboardChartPlot>
        <ChartMarks />
        <ChartCenter dir="ltr">{(point) => <><Roll text={point.text} /><span dir="auto">{point.label ?? t("Total")}</span></>}</ChartCenter>
        <DashboardChartTooltip />
      </DashboardChartPlot>
    </Chart>
  )
}

export type ReportRow = [section: string, metric: string, item: string, value: string | number, unit: string]
export const currencyUnits = (cents: number) => (cents / 100).toFixed(2)
