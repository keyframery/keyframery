<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { iso, NOW, onDay, type Project } from "../data"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { projectPath, projectStatuses } from "../projects-kit"
import { useProjectsT } from "../projects-strings"
import { useRouter } from "../router"
import { me, useStore } from "../store"
import ProjectDateField from "./ProjectDateField.vue"

type ProjectField = "name" | "leadId" | "startAt" | "dueAt"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const t = useProjectsT()
const ui = useT()
const router = useRouter()
const { state, actions } = useStore()
const creator = computed(() => me(state))
const leads = computed(() => state.team.filter(({ status }) => status === "active"))
const name = ref("")
const description = ref("")
const leadId = ref(creator.value?.id ?? leads.value[0]?.id ?? "")
const status = ref<Project["status"]>("planning")
const startAt = ref<string | null>(onDay().slice(0, 10))
const dueAt = ref<string | null>(onDay(14).slice(0, 10))
const errors = ref<Partial<Record<ProjectField, string>>>({})
const submitError = ref(false)

function submit() {
  const next: typeof errors.value = {}
  if (!name.value.trim()) next.name = t("Enter a project name.")
  if (!leads.value.some(({ id }) => id === leadId.value)) next.leadId = t("Choose a project lead.")
  if (!startAt.value || !Number.isFinite(Date.parse(startAt.value))) next.startAt = t("Choose a start date.")
  if (!dueAt.value || !Number.isFinite(Date.parse(dueAt.value))) next.dueAt = t("Choose a due date.")
  else if (startAt.value && dueAt.value < startAt.value) next.dueAt = t("The due date must be on or after the start date.")
  errors.value = next
  submitError.value = false
  if (Object.keys(next).length || !startAt.value || !dueAt.value) return

  try {
    const project = actions.createProject({
      name: name.value.trim(), description: description.value.trim(), leadId: leadId.value, status: status.value,
      color: `var(--chart-${state.projects.length % 5 + 1})`,
      memberIds: creator.value && creator.value.id !== leadId.value ? [leadId.value, creator.value.id] : [leadId.value],
      startAt: iso(Date.parse(startAt.value)), dueAt: iso(Date.parse(dueAt.value)),
      createdAt: iso(Math.max(Date.now(), NOW)),
    })
    emit("close")
    router.navigate(projectPath(project.id))
  } catch {
    submitError.value = true
  }
}
</script>

<template>
  <Dialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:520px]">
      <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
        <DialogHeader class="pr-0">
          <DialogTitle>{{ t("New project") }}</DialogTitle>
          <DialogDescription>{{ t("Set a lead and schedule for the new project.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Project name')" name="name" :error="errors.name">
          <Input dir="auto" required :maxlength="100" :value="name" @input="name = ($event.target as HTMLInputElement).value" />
        </LabelledField>
        <LabelledField :label="t('Description')" name="description">
          <Textarea dir="auto" :maxlength="1000" :rows="3" :value="description" @input="description = ($event.target as HTMLTextAreaElement).value" />
        </LabelledField>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LabelledField :label="t('Project lead')" :error="errors.leadId">
            <Choice :label="t('Project lead')" :value="leadId || null" :options="leads.map(({ id, name }) => ({ value: id, label: name }))" @change="leadId = $event" />
          </LabelledField>
          <LabelledField :label="ui('Status')">
            <Choice
              :label="ui('Status')" :value="status"
              :options="Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))"
              @change="status = $event as Project['status']"
            />
          </LabelledField>
          <LabelledField :label="t('Start date')" :error="errors.startAt">
            <ProjectDateField v-model:value="startAt" :label="t('Start date')" />
          </LabelledField>
          <LabelledField :label="ui('Due date')" :error="errors.dueAt">
            <ProjectDateField v-model:value="dueAt" :label="ui('Due date')" />
          </LabelledField>
        </div>
        <p v-if="submitError" role="alert" class="text-[13px] text-destructive">{{ t("The project could not be created.") }}</p>
        <DialogFooter>
          <DialogClose>{{ ui("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary">{{ t("Create project") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
