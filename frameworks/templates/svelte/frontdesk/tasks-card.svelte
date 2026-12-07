<script lang="ts">
  import { CalendarDays, GripVertical, ListChecks, MessageSquare, Paperclip } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle } from "$lib/components/keyframery/kanban"

  import type { Task } from "./data"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import { icon, linkLook, PeopleStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import TasksDate from "./tasks-date.svelte"
  import { taskPath } from "./tasks-paths"
  import { useTaskText } from "./tasks-strings"

  let { task, writable, origin }: { task: Task; writable: boolean; origin: string } = $props()
  const store = useStore()
  const router = useRouter()
  const taskText = useTaskText()
  const language = useLanguage()
  const number = (value: number) => count(value, language())
  let people = $derived(task.assigneeIds.flatMap((id) => store.state.team.find((member) => member.id === id) ?? []))
  let checked = $derived(task.checklist.filter((item) => item.done).length)
</script>

<KanbanCard value={task.id} class="gap-2">
  {#if task.labels.length > 0 || writable}
    <div class="flex min-w-0 items-center justify-between gap-2">
      <div class="flex min-w-0 flex-wrap items-center gap-1">
        {#each task.labels.slice(0, 2) as label (label)}
          <Badge variant="secondary" class="max-w-full"><span class="truncate" dir="auto">{label}</span></Badge>
        {/each}
      </div>
      {#if writable}<KanbanCardHandle value={task.id} aria-label={taskText("Move {task}", { task: task.title })} class="ms-auto shrink-0 text-muted-foreground"><GripVertical {...icon} /></KanbanCardHandle>{/if}
    </div>
  {/if}
  <KanbanCardTitle value={task.id} class="leading-tight">
    <LinkButton variant="ghost" size="sm" class={`${linkLook} inline text-start whitespace-normal wrap-anywhere`}
      link={linkProps(router, taskPath(task, origin))} dir="auto" data-kanban-no-drag="">{task.title}</LinkButton>
  </KanbanCardTitle>
  <KanbanCardMeta value={task.id} class="flex min-h-6 flex-wrap items-center justify-between gap-2">
    <div class="flex flex-wrap items-center gap-2">
      {#if task.dueAt}<span class="inline-flex items-center gap-1"><CalendarDays size={13} aria-hidden="true" /><TasksDate value={task.dueAt} overdue={task.status !== "done"} /></span>{/if}
      {#if task.checklist.length > 0}
        <span aria-label={taskText("{done} of {total} checklist items complete", { done: number(checked), total: number(task.checklist.length) })} class="inline-flex items-center gap-1">
          <ListChecks size={13} aria-hidden="true" /><bdi>{number(checked)}/{number(task.checklist.length)}</bdi>
        </span>
      {/if}
      {#if task.comments.length > 0}
        <span aria-label={taskText(task.comments.length === 1 ? "{count} comment" : "{count} comments", { count: number(task.comments.length) })} class="inline-flex items-center gap-1"><MessageSquare size={13} aria-hidden="true" />{number(task.comments.length)}</span>
      {/if}
      {#if task.attachments.length > 0}
        <span aria-label={taskText(task.attachments.length === 1 ? "{count} attachment" : "{count} attachments", { count: number(task.attachments.length) })} class="inline-flex items-center gap-1"><Paperclip size={13} aria-hidden="true" />{number(task.attachments.length)}</span>
      {/if}
    </div>
    <PeopleStack {people} class="ms-auto" />
  </KanbanCardMeta>
</KanbanCard>
