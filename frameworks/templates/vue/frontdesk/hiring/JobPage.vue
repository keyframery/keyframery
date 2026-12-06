<script setup lang="ts">
import { Archive, Ellipsis, Pencil, Plus, RotateCcw, Trash2 } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/keyframery/meter"

import { candidateStages } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { ErrorPage } from "../errors"
import { localeForLanguage } from "../format"
import { translate, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { toaster, useStore } from "../store"
import { Fact, Facts, Section } from "../team-kit"
import { counted, fill } from "../team-strings"
import AddCandidateDialog from "./AddCandidateDialog.vue"
import CandidatePipeline from "./CandidatePipeline.vue"
import JobStatusBadge from "./JobStatusBadge.vue"
import RejectCandidateDialog from "./RejectCandidateDialog.vue"
import { hiringPath, jobPath, jobTypeName, stageColor, stageName, useCandidateMove } from "./hiring-data"

const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const { pending, editable, move, reject } = useCandidateMove()
const adding = ref(false)
const closing = ref(false)
const deleting = ref(false)
const job = computed(() => state.jobs.find((row) => row.id === props.id))
const candidates = computed(() => state.candidates.filter((candidate) => candidate.jobId === props.id))
const manager = computed(() => state.team.find((member) => member.id === job.value?.hiringManagerId))
const inPipeline = computed(() => candidates.value.filter((row) => row.stage !== "rejected").length)
const progress = computed(() => candidateStages.filter((stage) => stage.id !== "rejected").map((stage) => ({
  ...stage, total: candidates.value.filter((row) => row.stage === stage.id).length,
})))

function setStatus(status: "open" | "closed") {
  try {
    actions.updateJob(props.id, { status })
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not save this job."))
  }
}
function remove() {
  try {
    actions.deleteJob(props.id)
    router.navigate(hiringPath)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not delete this job."))
  }
}
</script>

<template>
  <ErrorPage v-if="!job" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: hiringPath, label: t('Hiring') }" :title="job.title">
      <template #badges><JobStatusBadge :status="job.status" /></template>
      <template #description>{{ translate(t.language, job.department) }} · <bdi>{{ translate(t.language, job.location) }}</bdi> · {{ t(jobTypeName[job.type]) }}</template>
      <template v-if="editable" #actions>
        <Button>
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${jobPath(id)}/edit`))"><component :is="children" /></a></template>
          <Pencil v-bind="icon" />{{ t("Edit") }}
        </Button>
        <Button v-if="job.status === 'open'" @click="closing = true"><Archive v-bind="icon" />{{ t("Close job") }}</Button>
        <Button v-else :data-agent-confirm="`${job.status === 'draft' ? 'Publishes' : 'Reopens'} the ${job.title} job to applications`" @click="setStatus('open')">
          <RotateCcw v-bind="icon" />{{ t(job.status === "draft" ? "Publish job" : "Reopen job") }}
        </Button>
        <Button variant="primary" @click="adding = true"><Plus v-bind="icon" />{{ t("Add candidate") }}</Button>
        <Menu>
          <MenuTrigger :aria-label="t('More job actions')">
            <template #render="{ props }"><Button v-bind="props" size="icon" variant="ghost"><Ellipsis v-bind="icon" /></Button></template>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem value="delete" destructive :disabled="candidates.length > 0" @click="deleting = true">
              <Trash2 v-bind="icon" />{{ t(candidates.length ? "Delete (close it to keep its candidates)" : "Delete job") }}
            </MenuItem>
          </MenuContent>
        </Menu>
      </template>
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('About the role')">
          <p class="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{{ job.description }}</p>
        </Section>
        <Section :title="t('Pipeline')" :description="counted(t, inPipeline, '{count} candidate in the running', '{count} candidates in the running')">
          <ul class="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-5">
            <li v-for="stage in progress" :key="stage.id">
              <Meter :value="stage.total" :max="Math.max(1, candidates.length)" :aria-label="t(stageName(stage.id))" :locale="localeForLanguage(t.language)"
                :get-value-label="() => format.number(stage.total)" class="flex flex-col gap-2">
                <MeterLabel class="text-[12px] text-muted-foreground">{{ t(stageName(stage.id)) }}</MeterLabel>
                <span class="text-[20px] leading-none font-semibold tabular-nums">{{ format.number(stage.total) }}</span>
                <MeterTrack :style="{ '--meter-fill': stageColor[stage.id] }"><MeterIndicator /></MeterTrack>
              </Meter>
            </li>
          </ul>
        </Section>
      </div>
      <Section :title="t('Details')">
        <Facts>
          <Fact :label="t('Status')"><JobStatusBadge :status="job.status" /></Fact>
          <Fact :label="t('Hiring manager')">
            <span v-if="manager" class="flex min-w-0 items-center gap-2"><PersonAvatar :person="manager" /><InlineLink :to="`/profiles/user/${encodeURIComponent(manager.id)}`">{{ manager.name }}</InlineLink></span>
            <template v-else>{{ t("Unassigned") }}</template>
          </Fact>
          <Fact :label="t('Department')">{{ translate(t.language, job.department) }}</Fact>
          <Fact :label="t('Employment type')">{{ t(jobTypeName[job.type]) }}</Fact>
          <Fact :label="t('Location')"><bdi>{{ translate(t.language, job.location) }}</bdi></Fact>
          <Fact :label="t('Posted')"><bdi>{{ format.date(job.createdAt) }}</bdi></Fact>
          <Fact :label="t('Updated')"><bdi>{{ format.date(job.updatedAt) }}</bdi></Fact>
        </Facts>
      </Section>
    </div>
    <section aria-labelledby="job-candidates" class="flex min-w-0 flex-col gap-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="job-candidates" class="text-[15px] font-semibold tracking-tight">{{ t("Candidates") }}</h2>
        <span class="text-[13px] text-muted-foreground">{{ counted(t, candidates.length, "{count} application", "{count} applications") }}</span>
      </div>
      <CandidatePipeline :candidates="candidates" :jobs="state.jobs" :editable="editable" :move="move" :show-job="false" />
    </section>
    <RejectCandidateDialog v-if="pending && editable" :candidate="pending" @close="pending = null" @reject="reject" />
    <AddCandidateDialog v-if="adding" :job="job" @close="adding = false" />
    <AlertDialog v-model:open="closing">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ fill(t("Close {job}?"), { job: job.title }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("The job stops taking applications. Its candidates stay in the pipeline, and you can reopen it at any time.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm="`Closes the ${job.title} job to new applications`" @click="setStatus('closed')">{{ t("Close job") }}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog v-model:open="deleting">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ fill(t("Delete {job}?"), { job: job.title }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("This removes the job from Larkspur. It can’t be undone.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <AlertDialogClose variant="destructive" :data-agent-confirm="`Deletes the ${job.title} job`" @click="remove">{{ t("Delete job") }}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
