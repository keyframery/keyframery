"use client"

import { Clock3, Headphones, Mail, MessageCircle, ShieldCheck, Smile, Ticket as TicketIcon, Webhook } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { ChartConfig } from "@/components/ui/chart"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/ui/stat"

import { DAY, NOW, type Language, type Ticket } from "./data"
import { SeriesChart } from "./dashboard-widgets"
import { count, day, localeForLanguage, when } from "./format"
import { icon, InlineLink, pageStack, PageHeader } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { duration, usePeopleT } from "./people-strings"
import { useLanguage } from "./i18n"
import { inRange, range, useStore, type Period } from "./store"
import { isTicketActive, ticketNow, ticketSla } from "./ticket-metrics"

const path = "/dashboards/support"
const ticketsPath = "/support/tickets"

const channels = {
  email: { name: "Email", Icon: Mail },
  chat: { name: "Chat", Icon: MessageCircle },
  web: { name: "Web form", Icon: Webhook },
} as const

function average(values: number[]) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null
}

function supportFigures(tickets: Ticket[], period: Period, now: number, language: Language) {
  const bounds = range(period)
  const records = tickets.filter((ticket) => !ticket.mergedIntoId)
  const opened = records.filter((ticket) => inRange(ticket.createdAt, bounds))
  const queue = records.filter(isTicketActive)
  const replyMinutes = (ticket: Ticket) => ticket.firstResponseAt ? [(Date.parse(ticket.firstResponseAt) - Date.parse(ticket.createdAt)) / 60_000] : []
  const rated = (ticket: Ticket) => ticket.csat !== undefined && inRange(ticket.resolvedAt, bounds) ? [ticket.csat] : []
  const replies = opened.flatMap(replyMinutes)
  const ratings = records.flatMap(rated)
  const byChannel = (Object.keys(channels) as Ticket["channel"][]).map((channel) => {
    const tickets = opened.filter((ticket) => ticket.channel === channel)
    return {
      channel, total: tickets.length, share: opened.length ? tickets.length / opened.length : 0,
      reply: average(tickets.flatMap(replyMinutes)),
      csat: average(records.filter((ticket) => ticket.channel === channel).flatMap(rated)),
    }
  })
  const sla = opened.map((ticket) => ticketSla(ticket, now))
  const met = sla.filter((status) => status === "met").length
  const assessed = met + sla.filter((status) => status === "breached").length
  const bucketDays = period === 7 ? 1 : period === 30 ? 5 : 10
  const volume = Array.from({ length: period / bucketDays }, (_, index) => {
    const from = bounds[0] + index * bucketDays * DAY
    const bucket: [number, number] = [from, from + bucketDays * DAY]
    return {
      date: day(from, language),
      opened: opened.filter((ticket) => inRange(ticket.createdAt, bucket)).length,
      resolved: records.filter((ticket) => inRange(ticket.resolvedAt, bucket)).length,
    }
  })
  const awaiting = queue.filter((ticket) => !ticket.firstResponseAt)
    .sort((a, b) => a.slaDueAt.localeCompare(b.slaDueAt))

  return { opened, queue, replies, ratings, met, assessed, volume, awaiting, byChannel }
}

function SupportDashboard() {
  const { state } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const [now, setNow] = useState(NOW)
  const queryPeriod = Number(router.query.get("period"))
  const period = queryPeriod === 7 || queryPeriod === 90 ? queryPeriod : 30
  useEffect(() => {
    const tick = () => setNow(ticketNow())
    tick()
    const timer = setInterval(tick, 30_000)
    return () => clearInterval(timer)
  }, [])

  const data = supportFigures(state.tickets, period, now, language)
  const integer = (value: number) => count(value, language)
  const percent = new Intl.NumberFormat(localeForLanguage(language), { style: "percent", maximumFractionDigits: 0 }).format
  const scoreFormat = new Intl.NumberFormat(localeForLanguage(language), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format
  const rating = (value: number) => `${scoreFormat(value)} / ${integer(5)}`
  const firstReply = average(data.replies)
  const csat = average(data.ratings)
  const open = data.queue.filter((ticket) => ticket.status === "open").length
  const volumeConfig = useMemo(() => ({
    opened: { label: t("Opened"), color: "var(--chart-1)" },
    resolved: { label: t("Resolved"), color: "var(--chart-2)" },
  }) satisfies ChartConfig, [t])
  const stats = [
    { label: t("Open tickets"), Icon: Headphones, value: data.queue.length, format: integer, detail: t("{open} open · {pending} pending", { open: integer(open), pending: integer(data.queue.length - open) }) },
    { label: t("First response"), words: language === "ar", Icon: Clock3, value: firstReply ?? 0, format: (value: number) => firstReply === null ? "—" : duration(value, t, language), detail: t("Across {count} first replies", { count: integer(data.replies.length) }) },
    { label: t("SLA met"), Icon: ShieldCheck, value: data.assessed ? data.met / data.assessed : 0, format: (value: number) => data.assessed ? percent(value) : "—", detail: t("{met} of {assessed} assessed", { met: integer(data.met), assessed: integer(data.assessed) }) },
    { label: t("CSAT"), Icon: Smile, value: csat ?? 0, format: (value: number) => csat === null ? "—" : rating(value), detail: t("From {count} ratings", { count: integer(data.ratings.length) }) },
  ]

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Support dashboard")}
        description={t("Ticket volume, response time and customer satisfaction.")}
        actions={
          <>
            <SegmentedControl
              aria-label={t("Reporting period")}
              value={String(period)}
              onValueChange={(value) => value && router.setQuery({ period: value === "30" ? null : value }, { replace: false })}
            >
              {[7, 30, 90].map((days) => <SegmentedControlItem key={days} value={String(days)}>{t("{days} days", { days: integer(days) })}</SegmentedControlItem>)}
            </SegmentedControl>
            <Button render={<a {...linkProps(router, ticketsPath)} />}>
              <TicketIcon {...icon} />{t("Tickets")}
            </Button>
          </>
        }
      />

      <StatGroup aria-label={t("Support metrics")} gridClassName="grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, words, Icon, value, format, detail }) => (
          <Stat key={label} label={label} value={value} formatValue={format} className="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
            <StatLabel />
            <StatIcon className="hidden sm:grid"><Icon aria-hidden /></StatIcon>
            <StatValue className="text-[24px] sm:text-[28px]">
              {(point) => words ? <bdi dir="rtl">{point.text}</bdi> : <bdi dir="ltr"><Roll text={point.text} /></bdi>}
            </StatValue>
            <StatComparison>{detail}</StatComparison>
          </Stat>
        ))}
      </StatGroup>

      <div className="grid items-stretch gap-[var(--fd-section)] lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle render={<h2 />}>{t("Ticket volume")}</CardTitle>
            <CardDescription>{t("Opened and resolved in the last {days} days", { days: integer(period) })}</CardDescription>
          </CardHeader>
          <CardContent>
            <SeriesChart
              title={t("Tickets opened and resolved over time")}
              dir="ltr"
              type="bar"
              data={data.volume}
              config={volumeConfig}
              categoryKey="date"
              categoryGap={0.35}
              formatTick={integer} formatValue={integer}
              formatCategory={(label, index) => index % 2 === 0 ? label : ""}
              className="[--chart-height:15rem] sm:[--chart-height:17rem]"
            />
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle render={<h2 />}>{t("Tickets by channel")}</CardTitle>
            <CardDescription>{t("{count} opened in the last {days} days", { count: integer(data.opened.length), days: integer(period) })}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border">
            {data.byChannel.map(({ channel, total, share, reply, csat: score }) => {
              const { name, Icon } = channels[channel]
              return (
                <div key={channel} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <Icon {...icon} className="text-muted-foreground" />
                    <InlineLink to={`${ticketsPath}?channel=${channel}`} className="font-medium">{t(name)}</InlineLink>
                    <span className="ms-auto tabular-nums">{integer(total)}</span>
                    <span className="min-w-9 text-end text-xs text-muted-foreground tabular-nums">{percent(share)}</span>
                  </div>
                  <Progress aria-label={t("{channel} share of opened tickets", { channel: t(name) })} value={share * 100} locale={localeForLanguage(language)} className="[--progress-fill:var(--chart-1)]">
                    <ProgressTrack><ProgressIndicator /></ProgressTrack>
                  </Progress>
                  <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                    <span>{reply === null ? t("No replies yet") : t("First reply {time}", { time: duration(reply, t, language) })}</span>
                    <span>{score === null ? t("No ratings") : t("CSAT {score}", { score: rating(score) })}</span>
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle render={<h2 />}>{t("Awaiting first reply")}</CardTitle>
          <CardDescription>{t("{count} active tickets, earliest deadline first", { count: integer(data.awaiting.length) })}</CardDescription>
        </CardHeader>
        <CardContent>
          {data.awaiting.length === 0 ? (
            <p className="text-muted-foreground">{t("Every active ticket has a first reply.")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.awaiting.slice(0, 5).map((ticket) => {
                const company = state.companies.find((entry) => entry.id === ticket.companyId)
                const breached = ticketSla(ticket, now) === "breached"
                return (
                  <li key={ticket.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="hidden w-12 shrink-0 text-xs text-muted-foreground tabular-nums sm:block">#{ticket.number}</span>
                    <div className="flex min-w-0 flex-1 flex-col items-start">
                      <InlineLink to={`${ticketsPath}/${ticket.id}`} className="max-w-full whitespace-normal text-start leading-5">{ticket.subject}</InlineLink>
                      <span className="text-xs text-muted-foreground"><bdi>{company?.name}</bdi> · <bdi>{when(ticket.slaDueAt, language)}</bdi></span>
                    </div>
                    <Badge variant={breached ? "destructive" : "outline"}>{breached ? t("Breached") : t("Due soon")}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export const dashboardSupportRoutes: RouteDef[] = [
  { pattern: path, title: "Support dashboard", permission: "support:read", render: () => <SupportDashboard /> },
]
