<script setup lang="ts">
import { BriefcaseBusiness, CalendarClock, Handshake, Plus, UsersRound } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "@/components/keyframery/stat"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/keyframery/tabs"

import { useDashboardFormat } from "../dashboard-widgets"
import { useT } from "../i18n"
import { Choice, icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { counted } from "../team-strings"
import CandidatePipeline from "./CandidatePipeline.vue"
import JobsTable from "./JobsTable.vue"
import RejectCandidateDialog from "./RejectCandidateDialog.vue"
import { activeCandidate, hiringPath, useCandidateMove } from "./hiring-data"

const { state } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const { pending, editable, move, reject } = useCandidateMove()
const pipeline = computed(() => router.query.get("view") === "pipeline")
const view = computed(() => pipeline.value ? "pipeline" : "jobs")
const job = computed(() => state.jobs.find((row) => row.id === router.query.get("job")))
const candidates = computed(() => job.value ? state.candidates.filter((row) => row.jobId === job.value!.id) : state.candidates)
const active = computed(() => state.candidates.filter(activeCandidate).length)
const stats = computed(() => [
  { label: t("Open jobs"), icon: BriefcaseBusiness, value: state.jobs.filter((row) => row.status === "open").length,
    detail: counted(t, state.jobs.filter((row) => row.status === "draft").length, "{count} draft waiting", "{count} drafts waiting") },
  { label: t("Active candidates"), icon: UsersRound, value: active.value,
    detail: counted(t, state.candidates.length, "{count} application in total", "{count} applications in total") },
  { label: t("In interviews"), icon: CalendarClock, value: state.candidates.filter((row) => row.stage === "interview").length, detail: t("Across every open job") },
  { label: t("Offers out"), icon: Handshake, value: state.candidates.filter((row) => row.stage === "offer").length,
    detail: counted(t, state.candidates.filter((row) => row.stage === "hired").length, "{count} hire so far", "{count} hires so far") },
])
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Hiring')" :description="t('Open roles at Larkspur and the people applying for them.')">
      <template v-if="editable" #actions>
        <Button variant="primary">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${hiringPath}/new`))"><component :is="children" /></a></template>
          <Plus v-bind="icon" />{{ t("Create job") }}
        </Button>
      </template>
    </PageHeader>
    <StatGroup :aria-label="t('Hiring in figures')" grid-class-name="grid-cols-2 lg:grid-cols-4">
      <Stat v-for="item in stats" :key="item.label" :label="item.label" :value="item.value" :format-value="format.number" class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
        <StatLabel />
        <StatIcon class="hidden sm:grid"><component :is="item.icon" aria-hidden="true" /></StatIcon>
        <StatValue class="text-[24px] sm:text-[28px]" v-slot="{ state: point }"><bdi dir="ltr"><Roll :text="point.text" /></bdi></StatValue>
        <StatComparison class="whitespace-normal">{{ item.detail }}</StatComparison>
      </Stat>
    </StatGroup>
    <Tabs :value="view" class="gap-[var(--fd-gap)]" @value-change="(next) => router.setQuery({ view: next === 'pipeline' ? 'pipeline' : null }, { replace: false })">
      <TabsList :aria-label="t('Hiring views')">
        <TabsTab value="jobs">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, hiringPath))"><component :is="children" /></a></template>
          {{ t("Jobs") }}
        </TabsTab>
        <TabsTab value="pipeline">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${hiringPath}?view=pipeline`))"><component :is="children" /></a></template>
          {{ t("Pipeline") }}
        </TabsTab>
      </TabsList>
      <TabsPanel value="jobs"><JobsTable v-if="!pipeline" :editable="editable" /></TabsPanel>
      <TabsPanel value="pipeline">
        <div v-if="pipeline" class="flex min-w-0 flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <Choice :label="t('Job')" class="w-auto min-w-56 max-sm:w-full" :value="job?.id ?? 'all'"
              :options="[{ value: 'all', label: t('All jobs') }, ...state.jobs.map((row) => ({ value: row.id, label: row.title }))]"
              @change="(value) => router.setQuery({ job: value === 'all' ? null : value })" />
            <span class="text-[13px] text-muted-foreground">{{ counted(t, candidates.length, "{count} candidate", "{count} candidates") }}</span>
          </div>
          <CandidatePipeline :candidates="candidates" :jobs="state.jobs" :editable="editable" :move="move" :show-job="!job" />
          <RejectCandidateDialog v-if="pending && editable" :candidate="pending" @close="pending = null" @reject="reject" />
        </div>
      </TabsPanel>
    </Tabs>
  </div>
</template>
