<script setup lang="ts">
import { Activity, BanknoteArrowUp, CalendarDays, ChartNoAxesCombined, FileText, Phone, Trophy } from "@lucide/vue"
import { computed } from "vue"

import { ChartBar, ChartCursor, ChartGrid, ChartMarks, ChartPlot, ChartTick, ChartTooltip, ChartXAxis, ChartYAxis } from "@/components/keyframery/chart"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/keyframery/item"

import { salesData } from "../dashboard-sales"
import { change, dashboardGrid, dashboardStack, Metrics, NoRecords, Panel, PanelLink, RecordLink, SeriesChart, useDashboardFormat } from "../dashboard-widgets"
import { translate, useLanguage, useT } from "../i18n"
import { icon, PersonAvatar } from "../kit"
import { type Period, useStore } from "../store"

const ACTIVITY = {
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  note: { label: "Note", icon: FileText },
} as const

const props = defineProps<{ period: Period }>()
const t = useT()
const language = useLanguage()
const { state } = useStore()
const format = useDashboardFormat()
const data = computed(() => salesData(state, props.period))
const stats = computed(() => {
  const { pipeline, winRate, winRateBefore, booked, bookedBefore, weightedForecast } = data.value
  return [
    { label: t("Open pipeline"), value: pipeline, format: format.money, comparison: t("Current open deals"), icon: ChartNoAxesCombined },
    { label: t("Win rate"), value: winRate, format: format.percent, delta: change(winRate, winRateBefore), comparison: t("vs previous period"), icon: Trophy },
    { label: t("Closed-won value"), value: booked, format: format.money, delta: change(booked, bookedBefore), comparison: t("vs previous period"), icon: BanknoteArrowUp },
    { label: t("Weighted forecast"), value: weightedForecast, format: format.money, comparison: t("Through the next two months"), icon: Activity },
  ]
})
const stages = computed(() => data.value.stages.map((stage) => ({ ...stage, label: translate(language.value, stage.name) })))
const stageLabelGutter = computed(() => language.value === "ar" ? "mr-20 sm:mr-24" : "mr-12 sm:mr-16")
const stageCategory = (label: string, index: number) => {
  const stage = stages.value[index]
  return stage ? `${label} · ${format.number(stage.deals)}` : label
}
const stageTick = (cents: number) => language.value === "ar" ? format.compact(cents / 100) : format.compactMoney(cents)
const stageTint = (index: number) => `color-mix(in oklab, var(--chart-1) ${55 + index * 15}%, var(--card))`
const recent = computed(() => data.value.activities.slice(0, 5).map((entry) => ({
  entry, kind: ACTIVITY[entry.type], owner: state.team.find((member) => member.id === entry.ownerId),
})))
</script>

<template>
  <section :aria-label="t('CRM / Sales')" :class="dashboardStack">
    <Metrics :label="t('Sales metrics')" :items="stats" />
    <div :class="dashboardGrid">
      <Panel :title="t('Deals by stage')" :description="t('Open pipeline by deal stage')" class="lg:col-span-2">
        <template #action><PanelLink to="/crm/deals">{{ t("All deals") }}</PanelLink></template>
        <SeriesChart
          :title="t('Deals by stage')"
          type="bar"
          orientation="horizontal"
          class="[--chart-height:12.5rem] sm:[--chart-height:15rem]"
          :category-gap="0.44"
          :data="stages.map((stage) => ({ period: stage.label, total: stage.total }))"
          :config="{ total: { label: t('Open value'), color: 'var(--chart-1)' } }"
          :format-value="format.money"
          :format-category="stageCategory"
          :format-tick="stageTick"
        >
          <ChartYAxis v-slot="{ state: axis }" class="text-end">
            <!-- Keep each stage name and count in one bidi text run. -->
            <ChartTick v-for="{ key, label } in axis.ticks" :key="key" axis="y" :value="key">
              <bdi>{{ label }}</bdi>
            </ChartTick>
          </ChartYAxis>
          <ChartPlot :class="stageLabelGutter">
            <ChartGrid />
            <ChartCursor />
            <ChartMarks v-slot="{ state: chart }">
              <template v-for="(key, index) in (chart.barKeys as string[])" :key="key">
                <ChartBar v-if="stages[index]" :value="key" class="bg-[color:var(--fd-stage-color)]!" :style="{ '--fd-stage-color': stageTint(index) }">
                  <bdi aria-hidden="true" class="absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap text-xs font-medium tabular-nums">
                    {{ format.compactMoney(stages[index].total) }}
                  </bdi>
                </ChartBar>
              </template>
            </ChartMarks>
            <ChartTooltip />
          </ChartPlot>
          <ChartXAxis :class="stageLabelGutter" />
        </SeriesChart>
        <ul role="list" :aria-label="t('Deal counts by stage')" class="sr-only">
          <li v-for="stage in stages" :key="stage.id"><bdi>{{ stage.label }} · {{ format.number(stage.deals) }}</bdi></li>
        </ul>
      </Panel>
      <Panel :title="t('Sales leaderboard')" :description="t('Booked revenue by owner in this period')">
        <ol v-if="data.leaders.length" class="divide-y divide-border">
          <li v-for="({ member, won, total }, index) in data.leaders.slice(0, 5)" :key="member.id" class="grid grid-cols-[1rem_auto_minmax(0,1fr)_auto] items-center gap-2.5 py-3 first:pt-0 last:pb-0">
            <span class="text-end text-[12px] text-muted-foreground tabular-nums">{{ format.number(index + 1) }}</span>
            <PersonAvatar :person="member" />
            <div class="min-w-0">
              <span class="block truncate font-medium" :title="member.name">{{ member.name }}</span>
              <span class="text-[12px] text-muted-foreground tabular-nums">{{ format.number(won) }} {{ t(won === 1 ? "deal won" : "deals won") }}</span>
            </div>
            <span class="text-end font-medium tabular-nums">{{ format.money(total) }}</span>
          </li>
        </ol>
        <NoRecords v-else>{{ t("No deals were won in this period.") }}</NoRecords>
      </Panel>
    </div>
    <div :class="dashboardGrid">
      <Panel :title="t('Sales forecast')" :description="t('Open deals by close month, weighted by probability')" class="lg:col-span-2">
        <SeriesChart
          :title="t('Sales forecast')"
          type="bar"
          :data="data.forecast.map((row) => ({ ...row, period: format.month(row.month) }))"
          :config="{ total: { label: t('Open value'), color: 'var(--chart-2)' }, weighted: { label: t('Weighted value'), color: 'var(--chart-1)' } }"
          :format-value="format.money"
          :format-tick="format.compactMoney"
        />
      </Panel>
      <Panel :title="t('Recent activities')" :description="t('Calls, meetings and notes in this period')">
        <template #action><PanelLink to="/crm/activities">{{ t("All activities") }}</PanelLink></template>
        <ul v-if="recent.length" class="divide-y divide-border">
          <li v-for="{ entry, kind, owner } in recent" :key="entry.id">
            <Item class="px-0 py-2.5" size="sm">
              <ItemMedia variant="icon" class="size-8"><component :is="kind.icon" v-bind="icon" /></ItemMedia>
              <ItemContent class="min-w-0 gap-0.5">
                <ItemTitle class="min-w-0"><RecordLink :to="`/crm/activities/${entry.id}`">{{ entry.title }}</RecordLink></ItemTitle>
                <ItemDescription class="text-[12px]">{{ t(kind.label) }} · {{ format.day(entry.createdAt) }}{{ owner ? ` · ${owner.name}` : "" }}</ItemDescription>
              </ItemContent>
            </Item>
          </li>
        </ul>
        <NoRecords v-else>{{ t("No activities in this period.") }}</NoRecords>
      </Panel>
    </div>
  </section>
</template>
