<script setup lang="ts">
import { X } from "@lucide/vue"
import { computed, reactive, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/keyframery/date-picker"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import type { Board, Task, TaskStatus } from "../data"
import { date, localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { Choice, icon, LabelledField } from "../kit"
import { can, useStore } from "../store"
import { priorities } from "../tasks"
import { useStageTitle, useTaskText } from "../tasks-strings"
import TaskAssignees from "./TaskAssignees.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ board: Board; task?: Task }>()
const emit = defineEmits<{ created: [] }>()
const { state, actions } = useStore()
const language = useLanguage()
const t = useT()
const taskText = useTaskText()
const stage = useStageTitle()
const writable = computed(() => can(state, "tasks:write"))
const form = reactive({
  boardId: props.board.id,
  title: props.task?.title ?? "",
  description: props.task?.description ?? "",
  status: props.task?.status ?? "todo" as TaskStatus,
  priority: props.task?.priority ?? "normal" as Task["priority"],
  due: props.task?.dueAt?.slice(0, 10) ?? null as string | null,
  assigneeIds: props.task?.assigneeIds ?? [],
  labels: props.task?.labels.join(", ") ?? "",
})
const titleError = ref<string | null>(null)
const error = ref<string | null>(null)
const selectedBoard = computed(() => state.boards.find((item) => item.id === form.boardId) ?? props.board)
const statusOptions = computed(() => selectedBoard.value.columns.map((item) => ({ value: item.id, label: stage(item.title) })))
const priorityOptions = computed(() => Object.entries(priorities).map(([value, label]) => ({ value, label: taskText(label) })))
const currentStage = computed(() => {
  const status = props.task?.status
  return status ? stage(props.board.columns.find((column) => column.id === status)?.title ?? status) : ""
})
const assignees = computed(() => props.task?.assigneeIds.map((id) => state.team.find((member) => member.id === id)?.name).filter(Boolean).join(", "))

function chooseBoard(id: string) {
  form.boardId = id
  const { columns } = selectedBoard.value
  if (!columns.some((item) => item.id === form.status) && columns[0]) form.status = columns[0].id
}

function chooseStatus(value: string) {
  const column = selectedBoard.value.columns.find((item) => item.id === value)
  if (column) form.status = column.id
}

function submit() {
  if (!form.title.trim()) {
    titleError.value = taskText("Enter a task title.")
    return
  }
  const now = new Date().toISOString()
  try {
    const fields = {
      title: form.title.trim(), description: form.description.trim(), status: form.status,
      priority: form.priority, assigneeIds: [...form.assigneeIds],
      labels: [...new Set(form.labels.split(",").map((label) => label.trim()).filter(Boolean))],
      dueAt: form.due ? new Date(`${form.due}T09:00:00Z`).toISOString() : undefined,
      completedAt: form.status === "done" ? props.task?.completedAt ?? now : undefined,
    }
    if (props.task) {
      actions.updateTask(props.task.id, fields)
      error.value = null
    } else {
      const board = selectedBoard.value
      const position = Math.max(0, ...state.tasks.filter((row) => row.boardId === board.id && row.status === form.status).map((row) => row.position)) + 100
      actions.createTask({
        ...fields, boardId: board.id, projectId: board.projectId, position,
        checklist: [], comments: [], attachments: [], createdAt: now,
      })
      emit("created")
    }
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : taskText("The task could not be saved.")
  }
}
</script>

<template>
  <div v-if="!writable && task" class="flex flex-col gap-4 text-[13px]">
    <p dir="auto" class="whitespace-pre-wrap wrap-anywhere">{{ task.description || taskText("No description") }}</p>
    <dl class="grid grid-cols-2 gap-4 rounded-xl border border-border p-4">
      <div><dt class="text-muted-foreground">{{ taskText("Status") }}</dt><dd>{{ currentStage }}</dd></div>
      <div><dt class="text-muted-foreground">{{ taskText("Priority") }}</dt><dd>{{ taskText(priorities[task.priority]) }}</dd></div>
      <div><dt class="text-muted-foreground">{{ taskText("Due date") }}</dt><dd><time v-if="task.dueAt" :datetime="task.dueAt">{{ date(task.dueAt, language) }}</time><template v-else>{{ taskText("No due date") }}</template></dd></div>
      <div><dt class="text-muted-foreground">{{ taskText("Assignees") }}</dt><dd>{{ assignees || taskText("Unassigned") }}</dd></div>
    </dl>
    <div v-if="task.labels.length" class="flex flex-wrap gap-1"><Badge v-for="label in task.labels" :key="label" variant="secondary">{{ label }}</Badge></div>
  </div>
  <form v-else-if="writable" class="flex min-w-0 flex-col gap-4" @submit.prevent="submit">
    <LabelledField v-if="!task" :label="t('Board')">
      <Choice :label="t('Board')" :value="selectedBoard.id" :options="state.boards.map((item) => ({ value: item.id, label: item.title }))" @change="chooseBoard" />
    </LabelledField>
    <LabelledField :label="taskText('Title')" :error="titleError">
      <Input :value="form.title" :max-length="160" dir="auto" @value-change="(value: string) => { form.title = value; titleError = null }" />
    </LabelledField>
    <LabelledField :label="taskText('Description')">
      <Textarea v-model:value="form.description" class="min-h-20" :max-length="4000" dir="auto" />
    </LabelledField>
    <div class="grid grid-cols-2 gap-3">
      <LabelledField :label="t('Status')"><Choice :label="t('Status')" :value="form.status" :options="statusOptions" @change="chooseStatus" /></LabelledField>
      <LabelledField :label="taskText('Priority')"><Choice :label="taskText('Priority')" :value="form.priority" :options="priorityOptions" @change="(value) => form.priority = value as Task['priority']" /></LabelledField>
    </div>
    <LabelledField :label="t('Due date')" name="task-due">
      <div class="flex min-w-0 items-center gap-2">
        <DatePicker :value="form.due" :locale="localeForLanguage(language)" @value-change="(value: unknown) => form.due = typeof value === 'string' ? value : null">
          <DatePickerField class="flex-1">
            <DatePickerInput :aria-label="t('Due date')" />
            <DatePickerTrigger />
          </DatePickerField>
          <DatePickerContent>
            <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
            <CalendarGrid />
          </DatePickerContent>
        </DatePicker>
        <Button v-if="form.due" variant="ghost" size="icon-sm" :aria-label="taskText('Clear due date')" @click="form.due = null"><X v-bind="icon" /></Button>
      </div>
    </LabelledField>
    <LabelledField :label="taskText('Assignees')"><TaskAssignees :ids="form.assigneeIds" @change="form.assigneeIds = $event" /></LabelledField>
    <LabelledField :label="taskText('Labels')" :hint="taskText('Separate labels with commas.')">
      <Input v-model:value="form.labels" dir="auto" :max-length="180" :placeholder="taskText('Operations, Release')" />
    </LabelledField>
    <p v-if="error" role="alert" class="text-[13px] text-destructive">{{ error }}</p>
    <Button type="submit" variant="primary" class="self-start">{{ taskText(task ? "Save changes" : "Create task") }}</Button>
  </form>
</template>
