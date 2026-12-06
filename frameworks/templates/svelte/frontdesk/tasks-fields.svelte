<script lang="ts">
  import { X } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "$lib/components/keyframery/date-picker"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Board, Task, TaskStatus } from "./data"
  import { useLanguage, useT } from "./i18n"
  import { Choice, icon, LabelledField } from "./kit"
  import { can, useStore } from "./store.svelte"
  import TaskAssignees from "./tasks-assignees.svelte"
  import TasksDate from "./tasks-date.svelte"
  import { useStageTitle, useTaskText } from "./tasks-strings"

  let { board, task, onCreated }: { board: Board; task?: Task; onCreated: () => void } = $props()
  const store = useStore()
  const language = useLanguage()
  const t = useT()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const priorities = [
    { value: "low", label: "Low" }, { value: "normal", label: "Normal" },
    { value: "high", label: "High" }, { value: "urgent", label: "Urgent" },
  ] as const
  let writable = $derived(can(store.state, "tasks:write"))
  let boardId = $state(untrack(() => board.id))
  let selectedBoard = $derived(store.state.boards.find((item) => item.id === boardId) ?? board)
  let title = $state(untrack(() => task?.title ?? ""))
  let description = $state(untrack(() => task?.description ?? ""))
  let status = $state<TaskStatus>(untrack(() => task?.status ?? "todo"))
  let priority = $state<Task["priority"]>(untrack(() => task?.priority ?? "normal"))
  let due = $state<string | null>(untrack(() => task?.dueAt?.slice(0, 10) ?? null))
  let assigneeIds = $state<string[]>(untrack(() => task?.assigneeIds ?? []))
  let labels = $state(untrack(() => task?.labels.join(", ") ?? ""))
  let titleError = $state<string | null>(null)
  let error = $state<string | null>(null)

  function changeBoard(id: string) {
    boardId = id
    const next = store.state.boards.find((item) => item.id === id)
    if (next && !next.columns.some((item) => item.id === status) && next.columns[0]) status = next.columns[0].id
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!title.trim()) {
      titleError = taskText("Enter a task title.")
      return
    }
    const now = new Date().toISOString()
    try {
      const fields = {
        title: title.trim(), description: description.trim(), status, priority, assigneeIds: [...assigneeIds],
        labels: [...new Set(labels.split(",").map((label) => label.trim()).filter(Boolean))],
        dueAt: due ? new Date(`${due}T09:00:00Z`).toISOString() : undefined,
        completedAt: status === "done" ? task?.completedAt ?? now : undefined,
      }
      if (task) {
        store.actions.updateTask(task.id, fields)
        error = null
      } else {
        const position = Math.max(0, ...store.state.tasks.filter((row) => row.boardId === selectedBoard.id && row.status === status).map((row) => row.position)) + 100
        store.actions.createTask({
          ...fields, boardId: selectedBoard.id, projectId: selectedBoard.projectId, position,
          checklist: [], comments: [], attachments: [], createdAt: now,
        })
        onCreated()
      }
    } catch (failure) {
      error = failure instanceof Error ? failure.message : taskText("The task could not be saved.")
    }
  }
</script>

{#if !writable && task}
  <div class="flex flex-col gap-4 text-[13px]">
    <p dir="auto" class="whitespace-pre-wrap wrap-anywhere">{task.description || taskText("No description")}</p>
    <dl class="grid grid-cols-2 gap-4 rounded-xl border border-border p-4">
      <div><dt class="text-muted-foreground">{taskText("Status")}</dt><dd>{stage(board.columns.find((column) => column.id === task.status)?.title ?? task.status)}</dd></div>
      <div><dt class="text-muted-foreground">{taskText("Priority")}</dt><dd>{taskText(priorities.find((item) => item.value === task.priority)?.label ?? "Normal")}</dd></div>
      <div><dt class="text-muted-foreground">{taskText("Due date")}</dt><dd>{#if task.dueAt}<TasksDate value={task.dueAt} year class="" />{:else}{taskText("No due date")}{/if}</dd></div>
      <div><dt class="text-muted-foreground">{taskText("Assignees")}</dt><dd>{task.assigneeIds.map((id) => store.state.team.find((member) => member.id === id)?.name).filter(Boolean).join(", ") || taskText("Unassigned")}</dd></div>
    </dl>
    {#if task.labels.length > 0}
      <div class="flex flex-wrap gap-1">{#each task.labels as label (label)}<Badge variant="secondary">{label}</Badge>{/each}</div>
    {/if}
  </div>
{:else if writable}
  <form class="flex min-w-0 flex-col gap-4" onsubmit={submit}>
    {#if !task}
      <LabelledField label={t("Board")}>
        <Choice label={t("Board")} value={selectedBoard.id} options={store.state.boards.map((item) => ({ value: item.id, label: item.title }))} onChange={changeBoard} />
      </LabelledField>
    {/if}
    <LabelledField label={taskText("Title")} error={titleError}>
      <Input value={title} maxlength={160} dir="auto" onValueChange={(value) => { title = value; titleError = null }} />
    </LabelledField>
    <LabelledField label={taskText("Description")}><Textarea class="min-h-20" bind:value={description} maxlength={4000} dir="auto" /></LabelledField>
    <div class="grid grid-cols-2 gap-3">
      <LabelledField label={t("Status")}>
        <Choice label={t("Status")} value={status} onChange={(value) => {
          const column = selectedBoard.columns.find((item) => item.id === value)
          if (column) status = column.id
        }} options={selectedBoard.columns.map((item) => ({ value: item.id, label: stage(item.title) }))} />
      </LabelledField>
      <LabelledField label={taskText("Priority")}>
        <Choice label={taskText("Priority")} value={priority} onChange={(value) => (priority = value as Task["priority"])}
          options={priorities.map((option) => ({ ...option, label: taskText(option.label) }))} />
      </LabelledField>
    </div>
    <LabelledField label={t("Due date")} name="task-due">
      <div class="flex min-w-0 items-center gap-2">
        <DatePicker value={due} locale={language()} onValueChange={(value) => (due = typeof value === "string" ? value : null)}>
          <DatePickerField class="flex-1"><DatePickerInput aria-label={t("Due date")} /><DatePickerTrigger /></DatePickerField>
          <DatePickerContent>
            <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
            <CalendarGrid />
          </DatePickerContent>
        </DatePicker>
        {#if due}<Button variant="ghost" size="icon-sm" aria-label={taskText("Clear due date")} onclick={() => (due = null)}><X {...icon} /></Button>{/if}
      </div>
    </LabelledField>
    <LabelledField label={taskText("Assignees")}><TaskAssignees ids={assigneeIds} onChange={(ids) => (assigneeIds = ids)} /></LabelledField>
    <LabelledField label={taskText("Labels")} hint={taskText("Separate labels with commas.")}>
      <Input dir="auto" bind:value={labels} maxlength={180} placeholder={taskText("Operations, Release")} />
    </LabelledField>
    {#if error}<p role="alert" class="text-[13px] text-destructive">{error}</p>{/if}
    <Button type="submit" variant="primary" class="self-start">{taskText(task ? "Save changes" : "Create task")}</Button>
  </form>
{/if}
