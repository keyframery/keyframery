<script lang="ts">
  import { Clock3, Headphones, ShieldCheck, Smile, Ticket as TicketIcon } from "@lucide/svelte"
  import { onMount } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import type { ChartConfig } from "$lib/components/keyframery/chart"
  import { Progress, ProgressIndicator, ProgressTrack } from "$lib/components/keyframery/progress"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "$lib/components/keyframery/stat"

  import { average, channels, supportFigures } from "./dashboard-support"
  import { Panel, SeriesChart } from "./dashboard-widgets"
  import { NOW } from "./data"
  import { count, localeForLanguage, when } from "./format"
  import { useLanguage } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { duration, usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import { ticketNow, ticketSla } from "./ticket-metrics"

  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const getLanguage = useLanguage()
  const ticketsPath = "/support/tickets"
  let language = $derived(getLanguage())
  let now = $state(NOW)
  let period = $derived(([7, 30, 90] as const).find((days) => days === Number(router.query.get("period"))) ?? 30)
  onMount(() => {
    const update = () => { now = ticketNow() }
    update()
    const timer = setInterval(update, 30_000)
    return () => clearInterval(timer)
  })

  let data = $derived(supportFigures(store.state.tickets, period, now, language))
  let companyNames = $derived(new Map(can(store.state, "crm:read") ? store.state.companies.map(({ id, name }) => [id, name]) : []))
  const integer = (value: number) => count(value, language)
  let percent = $derived(new Intl.NumberFormat(localeForLanguage(language), { style: "percent", maximumFractionDigits: 0 }).format)
  let scoreFormat = $derived(new Intl.NumberFormat(localeForLanguage(language), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format)
  const rating = (value: number) => `${scoreFormat(value)} / ${integer(5)}`
  let firstReply = $derived(average(data.replies))
  let csat = $derived(average(data.ratings))
  let open = $derived(data.queue.filter((ticket) => ticket.status === "open").length)
  let volumeConfig = $derived({
    opened: { label: t("Opened"), color: "var(--chart-1)" },
    resolved: { label: t("Resolved"), color: "var(--chart-2)" },
  } satisfies ChartConfig)
  let stats = $derived([
    { label: t("Open tickets"), Icon: Headphones, value: data.queue.length, format: integer, detail: t("{open} open · {pending} pending", { open: integer(open), pending: integer(data.queue.length - open) }) },
    { label: t("First response"), words: language === "ar", Icon: Clock3, value: firstReply ?? 0, format: (value: number) => firstReply === null ? "—" : duration(value, t, language), detail: t("Across {count} first replies", { count: integer(data.replies.length) }) },
    { label: t("SLA met"), Icon: ShieldCheck, value: data.assessed ? data.met / data.assessed : 0, format: (value: number) => data.assessed ? percent(value) : "—", detail: t("{met} of {assessed} assessed", { met: integer(data.met), assessed: integer(data.assessed) }) },
    { label: t("CSAT"), Icon: Smile, value: csat ?? 0, format: (value: number) => csat === null ? "—" : rating(value), detail: t("From {count} ratings", { count: integer(data.ratings.length) }) },
  ])
</script>

<div class={pageStack}>
  <PageHeader title={t("Support dashboard")} description={t("Ticket volume, response time and customer satisfaction.")}>
    {#snippet actions()}
      <SegmentedControl aria-label={t("Reporting period")} value={String(period)}
        onValueChange={(value) => { if (value) router.setQuery({ period: value === "30" ? null : value }, { replace: false }) }}>
        {#each [7, 30, 90] as days (days)}
          <SegmentedControlItem value={String(days)}>{t("{days} days", { days: integer(days) })}</SegmentedControlItem>
        {/each}
      </SegmentedControl>
      {#if router.isReady(ticketsPath)}
        <LinkButton link={linkProps(router, ticketsPath)}><TicketIcon {...icon} />{t("Tickets")}</LinkButton>
      {/if}
    {/snippet}
  </PageHeader>

  <StatGroup aria-label={t("Support metrics")} gridClassName="grid-cols-2 lg:grid-cols-4">
    {#each stats as { label, words, Icon, value, format, detail } (label)}
      <Stat {label} {value} formatValue={format} class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
        <StatLabel />
        <StatIcon class="hidden sm:grid"><Icon aria-hidden="true" /></StatIcon>
        <StatValue class="text-[24px] sm:text-[28px]">
          {#snippet children(point)}
            {#if words}<bdi dir="rtl">{point.text}</bdi>{:else}<bdi dir="ltr"><Roll text={point.text} /></bdi>{/if}
          {/snippet}
        </StatValue>
        <StatComparison>{detail}</StatComparison>
      </Stat>
    {/each}
  </StatGroup>

  <div class="grid items-stretch gap-[var(--fd-section)] lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
    <Panel title={t("Ticket volume")} description={t("Opened and resolved in the last {days} days", { days: integer(period) })}>
      <SeriesChart
        title={t("Tickets opened and resolved over time")}
        dir="ltr" type="bar" data={data.volume} config={volumeConfig} categoryKey="date" categoryGap={0.35}
        formatTick={integer} formatValue={integer} formatCategory={(label, index) => index % 2 === 0 ? label : ""}
        class="[--chart-height:15rem] sm:[--chart-height:17rem]"
      />
    </Panel>
    <Panel title={t("Tickets by channel")} description={t("{count} opened in the last {days} days", { count: integer(data.opened.length), days: integer(period) })} contentClass="flex flex-col divide-y divide-border">
      {#each data.byChannel as { channel, total, share, reply, csat: score } (channel)}
        {@const { name, Icon } = channels[channel]}
        <div class="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
          <div class="flex items-center gap-2">
            <Icon {...icon} class="text-muted-foreground" />
            {#if router.isReady(ticketsPath)}
              <InlineLink to={`${ticketsPath}?channel=${channel}`} class="font-medium">{t(name)}</InlineLink>
            {:else}<span class="font-medium">{t(name)}</span>{/if}
            <span class="ms-auto tabular-nums">{integer(total)}</span>
            <span class="min-w-9 text-end text-xs text-muted-foreground tabular-nums">{percent(share)}</span>
          </div>
          <Progress aria-label={t("{channel} share of opened tickets", { channel: t(name) })} value={share * 100} locale={localeForLanguage(language)} class="[--progress-fill:var(--chart-1)]">
            <ProgressTrack><ProgressIndicator /></ProgressTrack>
          </Progress>
          <p class="flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
            <span>{reply === null ? t("No replies yet") : t("First reply {time}", { time: duration(reply, t, language) })}</span>
            <span>{score === null ? t("No ratings") : t("CSAT {score}", { score: rating(score) })}</span>
          </p>
        </div>
      {/each}
    </Panel>
  </div>

  <Panel title={t("Awaiting first reply")} description={t("{count} active tickets, earliest deadline first", { count: integer(data.awaiting.length) })}>
    {#if data.awaiting.length === 0}
      <p class="text-muted-foreground">{t("Every active ticket has a first reply.")}</p>
    {:else}
      <ul class="divide-y divide-border">
        {#each data.awaiting.slice(0, 5) as ticket (ticket.id)}
          {@const companyName = companyNames.get(ticket.companyId)}
          {@const breached = ticketSla(ticket, now) === "breached"}
          <li class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span class="hidden w-12 shrink-0 text-xs text-muted-foreground tabular-nums sm:block"><bdi>#{ticket.number}</bdi></span>
            <div class="flex min-w-0 flex-1 flex-col items-start">
              {#if router.isReady(`${ticketsPath}/${ticket.id}`)}
                <InlineLink to={`${ticketsPath}/${ticket.id}`} class="max-w-full whitespace-normal text-start leading-5">{ticket.subject}</InlineLink>
              {:else}<span class="text-sm font-semibold leading-5">{ticket.subject}</span>{/if}
              <span class="text-xs text-muted-foreground">{#if companyName}<bdi>{companyName}</bdi> · {/if}<bdi>{when(ticket.slaDueAt, language)}</bdi></span>
            </div>
            <Badge variant={breached ? "destructive" : "outline"}>{breached ? t("Breached") : t("Due soon")}</Badge>
          </li>
        {/each}
      </ul>
    {/if}
  </Panel>
</div>
