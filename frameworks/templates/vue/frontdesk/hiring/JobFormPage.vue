<script setup lang="ts">
import { computed, mergeProps, nextTick, reactive, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import type { Job } from "../data"
import { ErrorPage } from "../errors"
import { translate, useT } from "../i18n"
import { Choice, LabelledField, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { me, useStore } from "../store"
import JobStatusBadge from "./JobStatusBadge.vue"
import { departments, hiringPath, jobPath, jobStatusName, jobTypeName, stamp } from "./hiring-data"

type JobDraft = Pick<Job, "title" | "department" | "location" | "type" | "status" | "description" | "hiringManagerId">
type JobErrors = Partial<Record<keyof JobDraft | "save", string>>
const props = defineProps<{ id?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const job = computed(() => state.jobs.find((row) => row.id === props.id))
const saved = job.value
const draft = reactive<JobDraft>(saved
  ? { title: saved.title, department: saved.department, location: saved.location, type: saved.type, status: saved.status, description: saved.description, hiringManagerId: saved.hiringManagerId }
  : { title: "", department: "Engineering", location: "Remote · US", type: "Full-time", status: "draft", description: "", hiringManagerId: me(state)?.id ?? "" })
const errors = ref<JobErrors>({})
const form = ref<HTMLFormElement | null>(null)
const managers = computed(() => state.team.filter((member) => member.status === "active"))
const back = computed(() => job.value ? jobPath(job.value.id) : hiringPath)
const types = Object.keys(jobTypeName) as Job["type"][]
const statuses = Object.keys(jobStatusName) as Job["status"][]

function set<K extends keyof JobDraft>(key: K, value: JobDraft[K]) {
  draft[key] = value
  delete errors.value[key]
  delete errors.value.save
}
function submit() {
  const next: JobErrors = {}
  if (!draft.title.trim()) next.title = t("Enter a job title.")
  if (!draft.location.trim()) next.location = t("Enter where the role is based.")
  if (draft.description.trim().length < 40) next.description = t("Describe the role in at least 40 characters.")
  if (!managers.value.some((member) => member.id === draft.hiringManagerId)) next.hiringManagerId = t("Choose a hiring manager.")
  if (Object.keys(next).length) {
    errors.value = next
    void nextTick(() => form.value?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
    return
  }
  const values = { ...draft, title: draft.title.trim(), location: draft.location.trim(), description: draft.description.trim() }
  try {
    const at = stamp()
    if (job.value) {
      actions.updateJob(job.value.id, { ...values, updatedAt: at })
      router.navigate(jobPath(job.value.id))
    } else {
      const created = actions.createJob({ ...values, createdAt: at, updatedAt: at })
      router.navigate(jobPath(created.id))
    }
  } catch (error) {
    errors.value = { save: error instanceof Error ? error.message : t("Could not save this job.") }
  }
}
</script>

<template>
  <ErrorPage v-if="id && !job" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: back, label: job?.title ?? t('Hiring') }" :title="t(job ? 'Edit job' : 'Create job')"
      :description="job?.title ?? t('Describe the role, then publish it when it’s ready for applicants.')" />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card class="min-w-0">
        <form ref="form" novalidate class="flex flex-col gap-5" @submit.prevent="submit">
          <CardHeader><CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ t("Job details") }}
          </CardTitle></CardHeader>
          <CardContent class="grid gap-4 sm:grid-cols-2">
            <LabelledField :label="t('Job title')" name="title" :error="errors.title" class="sm:col-span-2">
              <Input name="title" :value="draft.title" dir="auto" :placeholder="t('e.g. Implementation Specialist')" @input="set('title', ($event.target as HTMLInputElement).value)" />
            </LabelledField>
            <LabelledField :label="t('Department')">
              <Choice :label="t('Department')" :value="draft.department" :options="departments.map((name) => ({ value: name, label: t(name) }))" @change="set('department', $event)" />
            </LabelledField>
            <LabelledField :label="t('Location')" name="location" :error="errors.location">
              <Input name="location" :value="draft.location" dir="auto" @input="set('location', ($event.target as HTMLInputElement).value)" />
            </LabelledField>
            <LabelledField :label="t('Employment type')">
              <Choice :label="t('Employment type')" :value="draft.type" :options="types.map((type) => ({ value: type, label: t(jobTypeName[type]) }))" @change="set('type', $event as Job['type'])" />
            </LabelledField>
            <LabelledField :label="t('Status')" :hint="draft.status === 'draft' ? t('Drafts are visible to your team only.') : undefined">
              <Choice :label="t('Status')" :value="draft.status" :options="statuses.map((status) => ({ value: status, label: t(jobStatusName[status]) }))" @change="set('status', $event as Job['status'])" />
            </LabelledField>
            <LabelledField :label="t('Hiring manager')" :error="errors.hiringManagerId" class="sm:col-span-2">
              <Choice :label="t('Hiring manager')" :value="draft.hiringManagerId || null" :placeholder="t('Choose a hiring manager')"
                :options="managers.map((member) => ({ value: member.id, label: `${member.name} · ${translate(t.language, member.title)}` }))" @change="set('hiringManagerId', $event)" />
            </LabelledField>
            <LabelledField :label="t('Description')" name="description" :error="errors.description" :hint="t('What the person will do and who they’ll work with.')" class="sm:col-span-2">
              <Textarea name="description" :rows="7" :value="draft.description" dir="auto" @input="set('description', ($event.target as HTMLTextAreaElement).value)" />
            </LabelledField>
            <p v-if="errors.save" role="alert" class="text-[13px] text-destructive sm:col-span-2">{{ errors.save }}</p>
          </CardContent>
          <CardFooter class="justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost">
              <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back))"><component :is="children" /></a></template>
              {{ t("Cancel") }}
            </Button>
            <Button type="submit" variant="primary" :data-agent-confirm="job ? `Saves changes to the ${job.title} job` : `Creates the ${draft.title.trim() || 'new'} job`">{{ t(job ? "Save job" : "Create job") }}</Button>
          </CardFooter>
        </form>
      </Card>
      <Card class="min-w-0">
        <template #render="{ props, children }"><aside v-bind="props"><component :is="children" /></aside></template>
        <CardHeader><CardTitle>
          <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
          {{ t("Listing preview") }}
        </CardTitle></CardHeader>
        <CardContent class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2"><JobStatusBadge :status="draft.status" /><Badge variant="outline">{{ t(jobTypeName[draft.type]) }}</Badge></div>
          <p class="text-[15px] font-semibold tracking-tight" dir="auto">{{ draft.title.trim() || t("Job title") }}</p>
          <p class="text-[13px] text-muted-foreground">{{ translate(t.language, draft.department) }} · <bdi>{{ translate(t.language, draft.location.trim()) || "—" }}</bdi></p>
          <p class="line-clamp-5 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{{ draft.description.trim() || t("The description appears here as applicants will read it.") }}</p>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
