<script setup lang="ts">
import { CalendarDays, CircleDollarSign, ListChecks, Ticket, TrendingUp } from "@lucide/vue"
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Checkbox } from "@/components/keyframery/checkbox"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/keyframery/item"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { TODAY } from "../data"
import { overviewData } from "../dashboard-overview"
import { change, dashboardGrid, dashboardStack, type Metric, Metrics, NoRecords, Panel, PanelLink, RecordLink, SeriesChart, sum, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { icon } from "../kit"
import { can, type Period, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ period: Period }>()
const t = useT()
const { state, actions } = useStore()
const format = useDashboardFormat()
const data = computed(() => overviewData(state, props.period))
const crm = computed(() => can(state, "crm:read"))
const billing = computed(() => can(state, "billing:read"))
const tasks = computed(() => can(state, "tasks:read"))
const taskWrite = computed(() => can(state, "tasks:write"))
const calendar = computed(() => can(state, "calendar:read"))
const support = computed(() => can(state, "support:read"))
const projectNames = computed(() => new Map(can(state, "projects:read") ? state.projects.map((project) => [project.id, project.name]) : []))
const stages = computed(() => data.value.buckets.map((bucket) => format.day(bucket.day)))
const months = computed(() => data.value.history.map((row) => format.month(row.month)))
const days = computed(() => data.value.daily.map((row) => format.day(row.day)))
const stats = computed(() => {
  const d = data.value
  const stats: Metric[] = []
  if (crm.value) stats.push({
    label: t("Pipeline created"), value: d.pipeline, format: format.money, icon: TrendingUp,
    delta: change(d.pipeline, sum(d.before, ({ value }) => value)), comparison: t("vs previous period"),
    series: { labels: stages.value, data: d.buckets.map(({ amount }) => amount) },
  })
  if (billing.value) stats.push({
    label: t("Monthly recurring revenue"), value: d.mrr, format: format.money, icon: CircleDollarSign,
    delta: change(d.mrr, d.history.at(-2)?.mrr ?? 0), comparison: t("vs prior month"),
    series: { labels: months.value, data: d.history.map(({ mrr }) => mrr) },
  })
  if (tasks.value) stats.push({
    label: t("My open tasks"), value: d.remaining, format: format.number, icon: ListChecks, comparison: t("Assigned to you"),
    series: {
      type: "bar", label: t("Open tasks by due date"),
      labels: [t("Overdue"), t("Today"), t("Next 7 days"), t("Later or undated")], data: d.taskBuckets,
    },
  })
  if (support.value) stats.push({
    label: t("Open tickets"), value: d.tickets.length, format: format.number, icon: Ticket, comparison: t("Open and pending"),
    series: { label: t("Tickets opened per day"), labels: days.value, data: d.daily.map(({ ticketsOpened }) => ticketsOpened) },
  })
  return stats
})
const myTasks = computed(() => data.value.tasks.slice(0, 5).map((task) => ({ task, done: task.status === "done", project: task.projectId ? projectNames.value.get(task.projectId) : undefined })))
</script>

<template>
  <section :aria-label="t('Overview')" :class="dashboardStack">
    <Metrics v-if="stats.length > 0" :label="t('Workspace metrics')" :items="stats" />
    <Panel v-if="!stats.length && !calendar" :title="t('Today')" :description="format.today(TODAY)">
      <NoRecords>{{ t("No workspace widgets are available for your role.") }}</NoRecords>
    </Panel>
    <div v-if="crm || billing" :class="crm && billing ? dashboardGrid : 'grid'">
      <Panel v-if="crm" :title="t('New deal value')" :description="t('Deals created in the reporting period')" :class="billing ? 'lg:col-span-2' : ''">
        <SeriesChart
          :title="t('New deal value')"
          type="bar"
          stacked
          class="[--chart-height:14rem] sm:[--chart-height:16.75rem]"
          :data="data.buckets.map((bucket, i) => ({ period: stages[i], open: bucket.open, won: bucket.won, lost: bucket.lost }))"
          :config="{ open: { label: t('Open'), color: 'color-mix(in oklab, var(--chart-1) 46%, var(--card))' }, won: { label: t('Won'), color: 'var(--chart-1)' }, lost: { label: t('Lost'), color: 'var(--chart-4)' } }"
          :format-value="format.money"
          :format-tick="format.compactMoney"
        />
      </Panel>
      <Panel v-if="billing" :title="t('Recurring revenue trend')" :description="t('Six months of subscriptions')">
        <div class="flex items-baseline justify-between gap-3 border-b border-border pb-3">
          <span class="text-muted-foreground">{{ t("Active subscriptions") }}</span>
          <span class="font-semibold tabular-nums">{{ format.number(data.activeSubscriptions.length) }}</span>
        </div>
        <div class="mt-4">
          <SeriesChart
            v-if="data.history.length"
            :title="t('Recurring revenue trend')"
            type="line"
            curve="smooth"
            :data="data.history.map((row, i) => ({ period: months[i], mrr: row.mrr }))"
            :config="{ mrr: { label: t('Monthly recurring revenue'), color: 'var(--chart-1)' } }"
            :format-value="format.money"
            :format-tick="format.compactMoney"
            class="[--chart-height:12.5rem] sm:[--chart-height:14.25rem]"
          />
          <NoRecords v-else>{{ t("No data in this period.") }}</NoRecords>
        </div>
      </Panel>
    </div>
    <section v-if="calendar || tasks" class="flex flex-col gap-3 pt-2" :aria-label="t('Today')">
      <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 class="text-[17px] font-semibold tracking-tight">{{ t("Today") }}</h2>
        <p class="text-[13px] text-muted-foreground">{{ format.today(TODAY) }}</p>
      </div>
      <div :class="`grid gap-[var(--fd-gap)] ${tasks && calendar ? 'lg:grid-cols-2' : ''}`">
        <Panel v-if="tasks" :title="t('My tasks')">
          <template #action><PanelLink to="/tasks">{{ t("All tasks") }}</PanelLink></template>
          <ul v-if="data.tasks.length" class="divide-y divide-border">
            <li v-for="{ task, done, project } in myTasks" :key="task.id" class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <Checkbox
                v-if="taskWrite"
                :aria-label="`${t(done ? 'Reopen task' : 'Complete task')}: ${task.title}${project ? ` · ${project}` : ''}`"
                :checked="done"
                :data-agent-confirm="done ? `Reopens task “${task.title}”` : `Completes task “${task.title}”`"
                @checked-change="(next: unknown) => actions.setTaskCompleted(task.id, next === true)"
              />
              <div class="min-w-0 flex-1">
                <RecordLink :to="`/tasks/${task.id}`">{{ task.title }}</RecordLink>
                <p v-if="project" class="truncate text-[12px] text-muted-foreground">{{ project }}</p>
              </div>
              <span v-if="task.dueAt" class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ format.day(task.dueAt) }}</span>
            </li>
          </ul>
          <NoRecords v-else>{{ t("No tasks assigned to you.") }}</NoRecords>
        </Panel>
        <Panel v-if="calendar" :title="t('Meetings')">
          <template #action><PanelLink to="/calendar">{{ t("Calendar") }}</PanelLink></template>
          <ul v-if="data.meetings.length" class="divide-y divide-border">
            <li v-for="event in data.meetings.slice(0, 5)" :key="event.id">
              <Item class="px-0 py-2.5" size="sm">
                <ItemMedia variant="icon" class="size-8"><CalendarDays v-bind="icon" /></ItemMedia>
                <ItemContent class="min-w-0 gap-0.5">
                  <ItemTitle class="min-w-0"><RecordLink :to="`/calendar/${event.id}`">{{ event.title }}</RecordLink></ItemTitle>
                  <ItemDescription class="text-[12px] tabular-nums">{{ event.allDay ? t("All day") : `${format.time(event.start)} – ${format.time(event.end)}` }}</ItemDescription>
                </ItemContent>
              </Item>
            </li>
          </ul>
          <NoRecords v-else>{{ t("No meetings on your calendar today.") }}</NoRecords>
        </Panel>
      </div>
    </section>
    <Panel v-if="support" :title="t('Open tickets')" :description="t('Awaiting action, in order of response deadline')">
      <template #action><PanelLink to="/support/tickets">{{ t("All tickets") }}</PanelLink></template>
      <Table v-if="data.tickets.length" :aria-label="t('Open tickets')" class="w-full table-fixed [--table-padding:0.35rem] sm:[--table-padding:0.75rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Ticket") }}</TableHead>
            <TableHead class="w-24 text-end">{{ t("Status") }}</TableHead>
            <TableHead class="hidden w-24 text-end sm:table-cell">{{ t("Response due") }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="ticket in data.tickets.slice(0, 5)" :key="ticket.id">
            <TableCell><RecordLink :to="`/support/tickets/${ticket.id}`"><span class="me-2 text-muted-foreground tabular-nums">#{{ ticket.number }}</span>{{ ticket.subject }}</RecordLink></TableCell>
            <TableCell class="text-end"><Badge :variant="ticket.status === 'open' ? 'outline' : 'secondary'">{{ t(ticket.status === "open" ? "Open" : "Pending") }}</Badge></TableCell>
            <TableCell class="hidden text-end text-muted-foreground sm:table-cell">{{ format.day(ticket.slaDueAt) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <NoRecords v-else>{{ t("No tickets are waiting for a response.") }}</NoRecords>
    </Panel>
  </section>
</template>
