<script setup lang="ts">
import { Clock3, Headphones, ShieldCheck, Smile, Ticket as TicketIcon } from "@lucide/vue"
import { computed, mergeProps, onMounted, onUnmounted, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import type { ChartConfig } from "@/components/keyframery/chart"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/keyframery/progress"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/keyframery/stat"

import { average, channels, supportFigures, ticketsPath } from "../dashboard-support"
import { Panel, SeriesChart } from "../dashboard-widgets"
import { NOW } from "../data"
import { count, localeForLanguage, when } from "../format"
import { useLanguage } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { duration, usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { ticketNow, ticketSla } from "../ticket-metrics"

const { state } = useStore()
const router = useRouter()
const t = usePeopleT()
const language = useLanguage()
const now = ref(NOW)
const period = computed(() => {
  const queryPeriod = Number(router.query.get("period"))
  return queryPeriod === 7 || queryPeriod === 90 ? queryPeriod : 30
})
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  const tick = () => { now.value = ticketNow() }
  tick()
  timer = setInterval(tick, 30_000)
})
onUnmounted(() => clearInterval(timer))
const data = computed(() => supportFigures(state.tickets, period.value, now.value, language.value))
const integer = (value: number) => count(value, language.value)
const percentFormat = computed(() => new Intl.NumberFormat(localeForLanguage(language.value), { style: "percent", maximumFractionDigits: 0 }).format)
const scoreFormat = computed(() => new Intl.NumberFormat(localeForLanguage(language.value), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format)
const percent = (value: number) => percentFormat.value(value)
const rating = (value: number) => `${scoreFormat.value(value)} / ${integer(5)}`
const volumeConfig = computed<ChartConfig>(() => ({
  opened: { label: t("Opened"), color: "var(--chart-1)" },
  resolved: { label: t("Resolved"), color: "var(--chart-2)" },
}))
const stats = computed(() => {
  const { replies, ratings, queue, met, assessed } = data.value
  const firstReply = average(replies)
  const csat = average(ratings)
  const open = queue.filter((ticket) => ticket.status === "open").length
  return [
    { label: t("Open tickets"), Icon: Headphones, value: queue.length, format: integer, detail: t("{open} open · {pending} pending", { open: integer(open), pending: integer(queue.length - open) }) },
    { label: t("First response"), words: language.value === "ar", Icon: Clock3, value: firstReply ?? 0, format: (value: number) => firstReply === null ? "—" : duration(value, t, language.value), detail: t("Across {count} first replies", { count: integer(replies.length) }) },
    { label: t("SLA met"), Icon: ShieldCheck, value: assessed ? met / assessed : 0, format: (value: number) => assessed ? percent(value) : "—", detail: t("{met} of {assessed} assessed", { met: integer(met), assessed: integer(assessed) }) },
    { label: t("CSAT"), Icon: Smile, value: csat ?? 0, format: (value: number) => csat === null ? "—" : rating(value), detail: t("From {count} ratings", { count: integer(ratings.length) }) },
  ]
})
const awaiting = computed(() => data.value.awaiting.slice(0, 5).map((ticket) => ({
  ticket, company: state.companies.find((entry) => entry.id === ticket.companyId), breached: ticketSla(ticket, now.value) === "breached",
})))
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Support dashboard')" :description="t('Ticket volume, response time and customer satisfaction.')">
      <template #actions>
        <SegmentedControl :aria-label="t('Reporting period')" :value="String(period)" @value-change="(value: unknown) => value && router.setQuery({ period: value === '30' ? null : String(value) }, { replace: false })">
          <SegmentedControlItem v-for="days in [7, 30, 90]" :key="days" :value="String(days)">{{ t("{days} days", { days: integer(days) }) }}</SegmentedControlItem>
        </SegmentedControl>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, ticketsPath))"><component :is="children" /></a></template>
          <TicketIcon v-bind="icon" />{{ t("Tickets") }}
        </Button>
      </template>
    </PageHeader>

    <StatGroup :aria-label="t('Support metrics')" grid-class-name="grid-cols-2 lg:grid-cols-4">
      <Stat v-for="{ label, words, Icon, value, format, detail } in stats" :key="label" :label="label" :value="value" :format-value="format" class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
        <StatLabel />
        <StatIcon class="hidden sm:grid"><component :is="Icon" aria-hidden="true" /></StatIcon>
        <StatValue v-slot="{ state: point }" class="text-[24px] sm:text-[28px]">
          <bdi v-if="words" dir="rtl">{{ point.text }}</bdi>
          <bdi v-else-if="language === 'ar'" dir="ltr" class="tabular-nums [unicode-bidi:isolate-override]">{{ point.text }}</bdi>
          <bdi v-else dir="ltr"><Roll :text="point.text" /></bdi>
        </StatValue>
        <StatComparison>{{ detail }}</StatComparison>
      </Stat>
    </StatGroup>

    <div class="grid items-stretch gap-[var(--fd-section)] lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
      <Panel :title="t('Ticket volume')" :description="t('Opened and resolved in the last {days} days', { days: integer(period) })">
        <SeriesChart
          :title="t('Tickets opened and resolved over time')"
          dir="ltr"
          type="bar"
          :data="data.volume"
          :config="volumeConfig"
          category-key="date"
          :category-gap="0.35"
          :format-tick="integer"
          :format-value="integer"
          :format-category="(label: string, index: number) => index % 2 === 0 ? label : ''"
          class="[--chart-height:15rem] sm:[--chart-height:17rem]"
        />
      </Panel>

      <Panel :title="t('Tickets by channel')" :description="t('{count} opened in the last {days} days', { count: integer(data.opened.length), days: integer(period) })" content-class="flex flex-col divide-y divide-border">
        <div v-for="{ channel, total, share, reply, csat: score } in data.byChannel" :key="channel" class="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
          <div class="flex items-center gap-2">
            <component :is="channels[channel].Icon" v-bind="icon" class="text-muted-foreground" />
            <InlineLink :to="`${ticketsPath}?channel=${channel}`" class="font-medium">{{ t(channels[channel].name) }}</InlineLink>
            <span class="ms-auto tabular-nums">{{ integer(total) }}</span>
            <span class="min-w-9 text-end text-xs text-muted-foreground tabular-nums">{{ percent(share) }}</span>
          </div>
          <Progress :aria-label="t('{channel} share of opened tickets', { channel: t(channels[channel].name) })" :value="share * 100" :locale="localeForLanguage(language)" class="[--progress-fill:var(--chart-1)]">
            <ProgressTrack><ProgressIndicator /></ProgressTrack>
          </Progress>
          <p class="flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
            <span>{{ reply === null ? t("No replies yet") : t("First reply {time}", { time: duration(reply, t, language) }) }}</span>
            <span>{{ score === null ? t("No ratings") : t("CSAT {score}", { score: rating(score) }) }}</span>
          </p>
        </div>
      </Panel>
    </div>

    <Panel :title="t('Awaiting first reply')" :description="t('{count} active tickets, earliest deadline first', { count: integer(data.awaiting.length) })">
      <p v-if="awaiting.length === 0" class="text-muted-foreground">{{ t("Every active ticket has a first reply.") }}</p>
      <ul v-else class="divide-y divide-border">
        <li v-for="{ ticket, company, breached } in awaiting" :key="ticket.id" class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <span class="hidden w-12 shrink-0 text-xs text-muted-foreground tabular-nums sm:block">#{{ ticket.number }}</span>
          <div class="flex min-w-0 flex-1 flex-col items-start">
            <InlineLink :to="`${ticketsPath}/${ticket.id}`" class="max-w-full whitespace-normal text-start leading-5">{{ ticket.subject }}</InlineLink>
            <span class="text-xs text-muted-foreground"><bdi>{{ company?.name }}</bdi> · <bdi>{{ when(ticket.slaDueAt, language) }}</bdi></span>
          </div>
          <Badge :variant="breached ? 'destructive' : 'outline'">{{ breached ? t("Breached") : t("Due soon") }}</Badge>
        </li>
      </ul>
    </Panel>
  </div>
</template>
