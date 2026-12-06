<script setup lang="ts">
/* The dashboards share one header (period, export) and one tab row; each view is its own page address.
   Phase (a) ports Overview; the other views render the placeholder until they are ported. */
import { Download } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/keyframery/tabs"

import { DASHBOARDS, type DashboardView } from "../dashboard"
import { analyticsReport } from "../dashboard-analytics"
import { overviewReport } from "../dashboard-overview"
import { salesReport } from "../dashboard-sales"
import { type ReportRow, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { csvCell, downloadText, icon, PageHeader, pageStack } from "../kit"
import PlaceholderBody from "../placeholder/PlaceholderBody.vue"
import { linkProps, useRouter } from "../router"
import { can, type Period, range, toaster, useStore } from "../store"
import AnalyticsDashboard from "./AnalyticsDashboard.vue"
import OverviewDashboard from "./OverviewDashboard.vue"
import SalesDashboard from "./SalesDashboard.vue"

type RevenuePeriod = 3 | 12 | 24

defineOptions({ inheritAttrs: false })
const props = defineProps<{ view: DashboardView }>()
const DAYS = [7, 30, 90] as const
const MONTHS = [3, 12, 24] as const
const PERIOD_LABELS = { 3: "3 months", 7: "7 days", 12: "12 months", 24: "24 months", 30: "30 days", 90: "90 days" } as const

const t = useT()
const { state } = useStore()
const router = useRouter()
const format = useDashboardFormat()
const requested = computed(() => Number(router.query.get("period")))
const period = computed<Period>(() => DAYS.find((value) => value === requested.value) ?? 30)
const months = computed<RevenuePeriod>(() => MONTHS.find((value) => value === requested.value) ?? 12)
const isRevenue = computed(() => props.view === "revenue")
const choices = computed(() => isRevenue.value ? MONTHS : DAYS)
const current = computed(() => DASHBOARDS.find(({ id }) => id === props.view)!)
const dates = computed(() => range(period.value))
const views = computed(() => DASHBOARDS.filter(({ path }) => router.canOpen(path)))

const reports: Partial<Record<DashboardView, () => ReportRow[]>> = {
  overview: () => overviewReport(state, period.value),
  analytics: () => analyticsReport(state, period.value),
  sales: () => salesReport(state, period.value),
}

function exportCsv() {
  const report = reports[props.view]?.()
  if (!report) return
  const rows = [
    ["Section", "Metric", "Item", "Value", "Unit"],
    ...report,
  ]
  const filename = `larkspur-${props.view}-${isRevenue.value ? `${months.value}m` : `${period.value}d`}.csv`
  downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
  toaster.success(t("Report exported"), { description: filename })
}

const destination = (page: typeof DASHBOARDS[number]) => {
  const sameUnits = isRevenue.value === (page.id === "revenue")
  return page.path + (sameUnits ? `?period=${isRevenue.value ? months.value : period.value}` : "")
}
const choose = (next: unknown) => {
  const page = views.value.find(({ id }) => id === next)
  if (page && next !== props.view) router.navigate(destination(page))
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader
      :title="t(view === 'overview' ? 'Dashboard' : current.label)"
      :description="isRevenue ? t('Monthly subscription and cash performance') : format.day(dates[0]) + ' – ' + format.date(dates[1] - 1)"
    >
      <template #actions>
        <SegmentedControl
          :aria-label="t('Reporting period')"
          :class="isRevenue ? 'max-sm:[--segmented-control-item-padding:0.5rem]' : undefined"
          :value="String(isRevenue ? months : period)"
          @value-change="(value: unknown) => value && router.setQuery({ period: String(value) }, { replace: false })"
        >
          <SegmentedControlItem v-for="value in choices" :key="value" :value="String(value)">{{ t(PERIOD_LABELS[value]) }}</SegmentedControlItem>
        </SegmentedControl>
        <Button v-if="reports[view] && can(state, 'export:read')" :aria-label="t('Export dashboard as CSV')" @click="exportCsv">
          <Download v-bind="icon" />
          {{ t("Export") }}
        </Button>
      </template>
    </PageHeader>
    <Tabs :value="view" class="gap-[var(--fd-section)]" @value-change="choose">
      <TabsList :aria-label="t('Dashboard views')">
        <TabsTab v-for="page in views" :key="page.id" :value="page.id">
          <template #render="{ props: tab, children }">
            <a v-bind="mergeProps(tab, linkProps(router, destination(page)))"><component :is="children" /></a>
          </template>
          {{ t(page.id === "sales" ? "Sales" : page.label) }}
        </TabsTab>
      </TabsList>
      <!-- React renders the panel without TabsPanels (no top margin); Vue needs the wrapper. -->
      <TabsPanels class="mt-0">
        <TabsPanel :value="view">
          <OverviewDashboard v-if="view === 'overview'" :period="period" />
          <AnalyticsDashboard v-else-if="view === 'analytics'" :period="period" />
          <SalesDashboard v-else-if="view === 'sales'" :period="period" />
          <PlaceholderBody v-else :title="current.label" />
        </TabsPanel>
      </TabsPanels>
    </Tabs>
  </div>
</template>
