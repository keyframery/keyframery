<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { PERIODS, PERIOD_LABELS } from "../dashboard-projects"
import { type ReportRow, useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { csvCell, downloadText, icon, PageHeader } from "../kit"
import { useRouter } from "../router"
import { can, type Period, range, toaster, useStore } from "../store"

const props = defineProps<{ title: string; period: Period; report: () => ReportRow[]; name: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const description = computed(() => {
  const [from, to] = range(props.period)
  return `${format.day(from)} – ${format.date(to - 1)}`
})
function exportCsv() {
  const rows = [["Section", "Metric", "Item", "Value", "Unit"], ...props.report().map(([section, metric, item, value, unit]) => [
    section, metric, /^\s*[=+@-]/.test(item) ? `'${item}` : item, value, unit,
  ])]
  const filename = `larkspur-${props.name}-${props.period}d.csv`
  downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
  toaster.success(t("Report exported"), { description: filename })
}
</script>

<template>
  <PageHeader :title="title" :description="description">
    <template #actions>
      <SegmentedControl :aria-label="t('Reporting period')" :value="String(period)" @value-change="(value: unknown) => value && router.setQuery({ period: String(value) }, { replace: false })">
        <SegmentedControlItem v-for="value in PERIODS" :key="value" :value="String(value)">{{ t(PERIOD_LABELS[value]) }}</SegmentedControlItem>
      </SegmentedControl>
      <Button v-if="can(state, 'export:read')" :aria-label="t('Export dashboard as CSV')" @click="exportCsv"><Download v-bind="icon" />{{ t("Export") }}</Button>
    </template>
  </PageHeader>
</template>
