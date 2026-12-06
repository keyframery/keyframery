<script setup lang="ts">
import { ArrowRight, Check, Ellipsis, Mail } from "@lucide/vue"
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuTrigger } from "@/components/keyframery/menu"
import { Textarea } from "@/components/keyframery/textarea"

import type { CandidateStage } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { ErrorPage } from "../errors"
import { useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { toaster, useStore } from "../store"
import { Fact, Facts, Section } from "../team-kit"
import { fill } from "../team-strings"
import RejectCandidateDialog from "./RejectCandidateDialog.vue"
import StageBadge from "./StageBadge.vue"
import StageMenuItems from "./StageMenuItems.vue"
import { candidatePath, hiringPath, jobPath, sourceName, stageName, useCandidateMove } from "./hiring-data"

const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const t = useT()
const format = useDashboardFormat()
const { pending, editable, move, reject } = useCandidateMove()
const steps: CandidateStage[] = ["applied", "screening", "interview", "offer", "hired"]
const candidate = computed(() => state.candidates.find((row) => row.id === props.id))
const notes = ref(candidate.value?.notes ?? "")
const job = computed(() => state.jobs.find((row) => row.id === candidate.value?.jobId))
const step = computed(() => candidate.value ? steps.indexOf(candidate.value.stage) : -1)
const next = computed(() => step.value >= 0 ? steps[step.value + 1] : undefined)
const others = computed(() => state.candidates.filter((row) => row.jobId === candidate.value?.jobId && row.id !== props.id && row.stage !== "rejected").slice(0, 5))
const notesChanged = computed(() => notes.value.trim() !== candidate.value?.notes.trim())

function save() {
  try {
    actions.updateCandidate(props.id, { notes: notes.value.trim() })
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Could not save these notes."))
  }
}
</script>

<template>
  <ErrorPage v-if="!candidate" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: job ? jobPath(job.id) : `${hiringPath}?view=pipeline`, label: job?.title ?? t('Hiring') }" :title="candidate.name">
      <template #lead><PersonAvatar :person="candidate" size="lg" /></template>
      <template #badges><StageBadge :stage="candidate.stage" /></template>
      <template #description><template v-if="job">{{ fill(t("Applied for {job}"), { job: job.title }) }} · </template><bdi>{{ candidate.location }}</bdi></template>
      <template #actions>
        <Button>
          <template #render="{ props, children }"><a v-bind="props" :href="`mailto:${candidate!.email}`"><component :is="children" /></a></template>
          <Mail v-bind="icon" />{{ t("Email") }}
        </Button>
        <Button v-if="editable && next" variant="primary" :data-agent-confirm="next === 'hired' ? `Marks ${candidate.name} as hired` : undefined" @click="move(candidate, next)">
          {{ fill(t("Move to {stage}"), { stage: t(stageName(next)) }) }}<ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
        </Button>
        <Menu v-if="editable">
          <MenuTrigger :aria-label="fill(t('Stage actions for {name}'), { name: candidate.name })">
            <template #render="{ props }"><Button v-bind="props" size="icon" variant="ghost"><Ellipsis v-bind="icon" /></Button></template>
          </MenuTrigger>
          <MenuContent align="end"><StageMenuItems :candidate="candidate" :move="move" /></MenuContent>
        </Menu>
      </template>
    </PageHeader>
    <Section :title="t('Progress')" :description="candidate.stage === 'rejected' ? t('This application was rejected. Move it to a stage to reopen it.') : undefined">
      <ol class="grid grid-cols-5 gap-2" :class="{ 'opacity-60': candidate.stage === 'rejected' }">
        <li v-for="(stage, index) in steps" :key="stage" :aria-current="step === index ? 'step' : undefined" class="flex min-w-0 flex-col gap-2">
          <span aria-hidden="true" class="h-1 rounded-full" :class="step >= index ? 'bg-[var(--chart-1)]' : 'bg-border'" />
          <span class="flex min-w-0 items-center gap-1.5 text-[12px] sm:text-[13px]" :class="step === index ? 'font-semibold' : 'text-muted-foreground'">
            <Check v-if="step > index" v-bind="icon" class="size-3.5 shrink-0 max-sm:hidden" />
            <span class="truncate">{{ t(stageName(stage)) }}</span>
          </span>
        </li>
      </ol>
    </Section>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('Notes')" :description="t('Shared with everyone who can see hiring.')">
          <form class="flex flex-col gap-3" @submit.prevent="save">
            <Textarea :aria-label="t('Notes')" :rows="5" :value="notes" :read-only="!editable" dir="auto" @input="notes = ($event.target as HTMLTextAreaElement).value" />
            <div v-if="editable" class="flex justify-end gap-2">
              <Button v-if="notesChanged" variant="ghost" type="button" @click="notes = candidate.notes">{{ t("Discard") }}</Button>
              <Button type="submit" :disabled="!notesChanged">{{ t("Save notes") }}</Button>
            </div>
          </form>
        </Section>
        <Section :title="t('Activity')">
          <ol class="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1.5 before:start-[5px] before:w-px before:bg-border">
            <li v-if="candidate.updatedAt !== candidate.appliedAt" class="relative text-[13px]">
              <span aria-hidden="true" class="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-[var(--chart-2)]" />
              <p class="font-medium">{{ fill(t("In {stage}"), { stage: t(stageName(candidate.stage)) }) }}</p>
              <p class="text-muted-foreground"><bdi>{{ format.date(candidate.updatedAt) }}</bdi></p>
            </li>
            <li class="relative text-[13px]">
              <span aria-hidden="true" class="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-muted-foreground" />
              <p class="font-medium">{{ fill(t("Applied through {source}"), { source: t(sourceName[candidate.source]).toLowerCase() }) }}</p>
              <p class="text-muted-foreground"><bdi>{{ format.date(candidate.appliedAt) }}</bdi></p>
            </li>
          </ol>
        </Section>
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('Details')">
          <Facts>
            <Fact :label="t('Email')"><a class="underline-offset-4 hover:underline" :href="`mailto:${candidate.email}`"><bdi>{{ candidate.email }}</bdi></a></Fact>
            <Fact :label="t('Location')"><bdi>{{ candidate.location }}</bdi></Fact>
            <Fact :label="t('Source')">{{ t(sourceName[candidate.source]) }}</Fact>
            <Fact :label="t('Job')"><InlineLink v-if="job" :to="jobPath(job.id)" class="text-start whitespace-normal">{{ job.title }}</InlineLink><template v-else>—</template></Fact>
            <Fact :label="t('Applied')"><bdi>{{ format.date(candidate.appliedAt) }}</bdi></Fact>
          </Facts>
        </Section>
        <Section :title="t('Also applying')">
          <ul v-if="others.length" class="flex flex-col gap-2.5">
            <li v-for="row in others" :key="row.id" class="flex min-w-0 items-center gap-2.5">
              <PersonAvatar :person="row" />
              <InlineLink :to="candidatePath(row.id)" class="min-w-0 flex-1 truncate text-start">{{ row.name }}</InlineLink>
              <StageBadge :stage="row.stage" />
            </li>
          </ul>
          <p v-else class="py-2 text-[13px] text-muted-foreground">{{ t("No one else is in the running for this job.") }}</p>
        </Section>
      </div>
    </div>
    <RejectCandidateDialog v-if="pending && editable" :candidate="pending" @close="pending = null" @reject="reject" />
  </div>
</template>
