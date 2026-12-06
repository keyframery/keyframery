<script setup lang="ts">
import { reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import type { Candidate, Job } from "../data"
import { translate, useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"
import { fill } from "../team-strings"
import { isEmail, sourceName, stamp } from "./hiring-data"

const props = defineProps<{ job: Job }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const draft = reactive({ name: "", email: "", location: "", source: "careers" as Candidate["source"] })
const errors = ref<Partial<Record<"name" | "email" | "save", string>>>({})
const sources = Object.keys(sourceName) as Candidate["source"][]
function set<K extends keyof typeof draft>(key: K, value: typeof draft[K]) {
  draft[key] = value
  errors.value = {}
}
function submit() {
  const email = draft.email.trim().toLowerCase()
  const next: typeof errors.value = {}
  if (!draft.name.trim()) next.name = t("Enter the candidate’s name.")
  if (!isEmail(email)) next.email = t("Enter a valid email address.")
  else if (state.candidates.some((candidate) => candidate.jobId === props.job.id && candidate.email === email)) next.email = t("This person has already applied for this job.")
  if (Object.keys(next).length) { errors.value = next; return }
  try {
    const at = stamp()
    actions.createCandidate({
      jobId: props.job.id, name: draft.name.trim(), email, stage: "applied", source: draft.source,
      location: draft.location.trim() || props.job.location, appliedAt: at, updatedAt: at, notes: "", attachments: [],
    })
    emit("close")
  } catch (error) {
    errors.value = { save: error instanceof Error ? error.message : t("Could not add this candidate.") }
  }
}
</script>

<template>
  <Dialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:480px]">
      <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Add candidate") }}</DialogTitle>
          <DialogDescription>{{ fill(t("They start in Applied for {job}."), { job: job.title }) }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Full name')" name="name" :error="errors.name">
          <Input :value="draft.name" dir="auto" autocomplete="off" @input="set('name', ($event.target as HTMLInputElement).value)" />
        </LabelledField>
        <LabelledField :label="t('Email')" name="email" :error="errors.email">
          <Input :value="draft.email" dir="ltr" inputmode="email" autocomplete="off" @input="set('email', ($event.target as HTMLInputElement).value)" />
        </LabelledField>
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField :label="t('Location')" name="location" :hint="t('Leave empty to use the job’s location.')">
            <Input :value="draft.location" dir="auto" :placeholder="translate(t.language, job.location)" @input="set('location', ($event.target as HTMLInputElement).value)" />
          </LabelledField>
          <LabelledField :label="t('Source')">
            <Choice :label="t('Source')" :value="draft.source" :options="sources.map((source) => ({ value: source, label: t(sourceName[source]) }))" @change="set('source', $event as Candidate['source'])" />
          </LabelledField>
        </div>
        <p v-if="errors.save" role="alert" class="text-[13px] text-destructive">{{ errors.save }}</p>
        <DialogFooter>
          <DialogClose variant="ghost">{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :data-agent-confirm="`Adds ${draft.name.trim() || 'a candidate'} to the ${job.title} pipeline`">{{ t("Add candidate") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
