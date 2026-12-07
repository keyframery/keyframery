<script setup lang="ts">
import { Files, HardDrive, Share2, Upload } from "@lucide/vue"
import { computed } from "vue"

import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"

import { bytes, filesData, filesReport } from "../dashboard-files"
import { usePeriod } from "../dashboard-projects"
import { change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RankedList, SeriesChart, share, useDashboardFormat } from "../dashboard-widgets"
import { ago, counted, fill } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, pageStack } from "../kit"
import { useStore } from "../store"
import DashboardFileList from "./DashboardFileList.vue"
import StandaloneDashboardHeader from "./StandaloneDashboardHeader.vue"

const { state } = useStore()
const t = useT()
const language = useLanguage()
const format = useDashboardFormat()
const period = usePeriod()
const data = computed(() => filesData(state, period.value))
const size = (n: number) => bytes(language.value, n)
const stats = computed(() => {
  const { plan, used, quota, added, addedBefore, shared } = data.value
  return [
    { label: t("Storage used"), value: used, format: size, comparison: plan ? fill(t("{share} of {quota} on {plan}"), { share: format.percent(share(used, quota)), quota: size(quota), plan: plan.name }) : undefined, icon: HardDrive },
    { label: t("Files"), value: state.files.length, format: format.number, comparison: counted(t, state.folders.length, "In {count} folder", "In {count} folders"), icon: Files },
    { label: t("Files added"), value: added.length, format: format.number, delta: change(added.length, addedBefore.length), comparison: t("vs previous period"), icon: Upload },
    { label: t("Shared files"), value: shared.length, format: format.number, comparison: fill(t("{share} of all files"), { share: format.percent(share(shared.length, state.files.length)) }), icon: Share2 },
  ]
})
const mostShared = computed(() => [...data.value.shared].sort((a, b) => b.sharedWith.length - a.sharedWith.length).slice(0, 6))
const peopleById = computed(() => new Map(state.team.map((member) => [member.id, member])))
</script>

<template>
  <div :class="pageStack">
    <StandaloneDashboardHeader :title="t('Files dashboard')" :period="period" :report="() => filesReport(state, period)" name="files" />
    <section :aria-label="t('Files dashboard')" :class="dashboardStack">
      <Metrics :label="t('File metrics')" :items="stats" />
      <div :class="dashboardGrid">
        <Panel :title="t('Storage by type')" :description="t('What takes up your space')" class="lg:col-span-2">
          <div class="flex flex-col gap-5">
            <Meter :value="data.used" :max="Math.max(1, data.quota)" :aria-label="t('Storage used')" :locale="format.locale" :get-value-label="() => `${size(data.used)} / ${size(data.quota)}`" class="flex flex-col gap-2">
              <div class="flex items-baseline justify-between gap-3 text-[13px]">
                <span class="font-medium"><bdi>{{ size(data.used) }}</bdi> <span class="font-normal text-muted-foreground">{{ fill(t("of {quota}"), { quota: size(data.quota) }) }}</span></span>
                <span class="text-muted-foreground tabular-nums">{{ fill(t("{size} free"), { size: size(Math.max(0, data.quota - data.used)) }) }}</span>
              </div>
              <MeterTrack class="h-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
            </Meter>
            <ul class="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <li v-for="kind in data.byKind" :key="kind.id" class="flex min-w-0 flex-col gap-1 rounded-[10px] p-3 shadow-[inset_0_0_0_1px_var(--border)]">
                <span class="flex items-center gap-1.5 text-[12px] text-muted-foreground"><component :is="kind.icon" v-bind="icon" class="size-3.5" />{{ t(kind.label) }}</span>
                <bdi class="text-[16px] font-semibold tabular-nums">{{ size(kind.size) }}</bdi>
                <span class="text-[12px] text-muted-foreground">{{ counted(t, kind.files, "{count} file", "{count} files") }}</span>
              </li>
            </ul>
          </div>
        </Panel>
        <Panel :title="t('Share of storage')" :description="t('By file type')">
          <MixChart :title="t('Storage used')" :items="data.byKind.map((kind) => ({ label: t(kind.label), value: kind.size }))" :format="size" />
        </Panel>
      </div>
      <div :class="dashboardGrid">
        <Panel :title="t('Uploads')" :description="period === 7 ? t('Files added each day') : t('Files added each week')" :class="data.showProjects ? 'lg:col-span-2' : 'lg:col-span-3'">
          <SeriesChart
            :title="t('Uploads')"
            type="bar"
            :data="data.series.map((row) => ({ period: format.day(row.from), files: row.files }))"
            :config="{ files: { label: t('Files added'), color: 'var(--chart-1)' } }"
            :format-value="format.number"
          />
        </Panel>
        <Panel v-if="data.showProjects" :title="t('Storage by project')" :description="t('Largest projects first')">
          <template #action><PanelLink to="/projects">{{ t("All projects") }}</PanelLink></template>
          <RankedList :items="data.byProject.map((row) => ({ label: row.projectId ? row.name : t('No project'), value: row.value }))" :total="data.used" :format="size" />
        </Panel>
      </div>
      <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
        <Panel :title="t('Recently changed')">
          <template #action><PanelLink to="/files">{{ t("All files") }}</PanelLink></template>
          <DashboardFileList :files="data.recent">
            <template #detail="{ file }">{{ peopleById.get(file.ownerId)?.name }} · <bdi>{{ ago(file.updatedAt, language) }}</bdi></template>
          </DashboardFileList>
        </Panel>
        <Panel :title="t('Shared with teammates')" :description="counted(t, data.shared.length, '{count} file shared', '{count} files shared')">
          <DashboardFileList v-if="mostShared.length" :files="mostShared" :people="(file) => file.sharedWith.map((entry) => peopleById.get(entry.memberId))">
            <template #detail="{ file }">{{ counted(t, file.sharedWith.length, "Shared with {count} person", "Shared with {count} people") }}</template>
          </DashboardFileList>
          <NoRecords v-else>{{ t("No files are shared yet.") }}</NoRecords>
        </Panel>
      </div>
    </section>
  </div>
</template>
