<script lang="ts">
  import { Plus } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { DataTable, type DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import { boardColumns, TODAY, type Task } from "./data"
  import { useT } from "./i18n"
  import { icon, InlineLink, pageStack, PageHeader } from "./kit"
  import { useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"
  import TasksDate from "./tasks-date.svelte"
  import { boardPath, taskAddress, taskPath } from "./tasks-paths"
  import TaskSheet from "./tasks-sheet.svelte"
  import { useStageTitle, useTaskText } from "./tasks-strings"
  import { parts } from "./tasks-table-parts"
  import TableContent from "./tasks-table-content.svelte"
  import TableTools from "./tasks-table-tools.svelte"
  import TaskViews from "./tasks-views.svelte"

  let { detail, origin }: { detail?: Task; origin?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const todoFilters = ["status", "board", "due"] as const
  const dueFilters = ["Overdue", "Today", "Upcoming", "No due date"] as const
  const pageSizes = [12, 24, 48]
  const priorities = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" } as const
  const getRowId = (task: Task) => task.id
  let creating = $state(false)
  let writable = $derived(can(store.state, "tasks:write"))
  let back = $derived(origin ?? taskAddress(router))
  let query = $derived(new URLSearchParams(back.split("?")[1]))
  let sortField = $derived(query.get("sort") ?? "due")
  let sort = $derived({ id: sortField.replace(/^-/, ""), direction: sortField.startsWith("-") ? "descending" as const : "ascending" as const })
  let mine = $derived(query.get("assignee") === "me")
  let member = $derived(me(store.state))
  let rows = $derived(mine ? store.state.tasks.filter((task) => !!member && task.assigneeIds.includes(member.id)) : store.state.tasks)
  let board = $derived(detail ? store.state.boards.find((item) => item.id === detail.boardId) : store.state.boards[0])
  let filters = $derived(Object.fromEntries(todoFilters.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []])))
  let columns: DataTableColumnDef<Task>[] = $derived([
    ...(writable ? [{
      id: "complete", header: taskText("Done"), hideable: false, sortable: false,
      accessor: (task: Task) => task.status === "done", cell: complete,
    }] : []),
    { id: "title", header: t("Task"), accessor: (task) => task.title, searchable: true, hideable: false, cell: title },
    {
      id: "board", header: t("Board"), accessor: "boardId",
      sortValue: (task) => boardTitle(task.boardId) ?? "",
      hideBelow: "sm", filter: { options: store.state.boards.map((item) => ({ value: item.id, label: item.title })) },
      cell: boardCell,
    },
    {
      id: "status", header: t("Status"), accessor: stageTitle, hideBelow: "sm",
      filter: { options: boardColumns.map((column) => ({ value: column.title, label: stage(column.title) })) }, cell: status,
    },
    {
      id: "due", header: taskText("Due"), accessor: (task) => {
        if (!task.dueAt) return "No due date"
        const target = Date.parse(task.dueAt.slice(0, 10))
        return target < TODAY ? (task.status === "done" ? "" : "Overdue") : target === TODAY ? "Today" : "Upcoming"
      },
      sortValue: (task) => task.dueAt ?? "9999",
      filter: { options: dueFilters.map((value) => ({ value, label: taskText(value) })) }, cell: due,
    },
    {
      id: "priority", header: taskText("Priority"), accessor: (task) => priorities[task.priority], hideBelow: "md", cell: priority,
    },
    {
      id: "assignees", header: taskText("Assignees"), hideBelow: "md", searchable: true,
      accessor: (task) => task.assigneeIds.map((id) => store.state.team.find((person) => person.id === id)?.name ?? "").filter(Boolean).join(", "),
    },
  ])

  const boardTitle = (id: string) => store.state.boards.find((item) => item.id === id)?.title
  const stageTitle = (task: Task) => boardColumns.find((column) => column.id === task.status)?.title ?? task.status
</script>

{#snippet complete(task: Task)}
  <Checkbox checked={task.status === "done"} aria-label={taskText(task.status === "done" ? "Reopen {task}" : "Complete {task}", { task: task.title })}
    onCheckedChange={(checked) => store.actions.setTaskCompleted(task.id, checked === true)} />
{/snippet}
{#snippet title(task: Task)}
  <div class="flex min-w-0 flex-col">
    <InlineLink to={taskPath(task, back)} class="max-w-48 self-start whitespace-normal text-start wrap-anywhere sm:max-w-sm"><bdi class={task.status === "done" ? "font-medium text-muted-foreground line-through decoration-muted-foreground/60" : undefined}>{task.title}</bdi></InlineLink>
    <bdi class="max-w-48 truncate text-xs text-muted-foreground @min-[30rem]/data-table:hidden">{boardTitle(task.boardId)}</bdi>
  </div>
{/snippet}
{#snippet boardCell(task: Task)}
  <InlineLink to={boardPath(task.boardId)}>{boardTitle(task.boardId) ?? "—"}</InlineLink>
{/snippet}
{#snippet status(task: Task)}
  <Badge variant={task.status === "done" ? "success" : "secondary"}>{stage(stageTitle(task))}</Badge>
{/snippet}
{#snippet due(task: Task)}<TasksDate value={task.dueAt} overdue={task.status !== "done"} />{/snippet}
{#snippet priority(task: Task)}
  <Badge variant={task.priority === "urgent" ? "destructive" : "outline"}>{taskText(priorities[task.priority])}</Badge>
{/snippet}
{#snippet action()}<Button variant="primary" onclick={() => (creating = true)}><Plus {...icon} /> {taskText("New task")}</Button>{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Todo")} description={taskText("Find tasks across all boards and check off finished work.")} actions={board && writable ? action : undefined} />
  <TaskViews view="todo" />
  <DataTable label={t("Todo")} data={rows} {columns} selectable={false} {getRowId}
    search={query.get("q") ?? ""}
    onSearchChange={(next) => router.setQuery({ q: next || null, page: null }, { replace: true })}
    {filters}
    onFiltersChange={(next) => router.setQuery({ ...Object.fromEntries(todoFilters.map((key) => [key, next[key]?.join(",") || null])), page: null }, { replace: true })}
    {sort} onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })}
    page={Math.max(1, Number(query.get("page")) || 1)}
    onPageChange={(next) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })}
    defaultPageSize={12} {pageSizes}>
    <TableTools toolbar {mine} toggleMine={() => router.setQuery({ assignee: mine ? null : "me", page: null })} />
    <parts.Content class="overflow-hidden rounded-[var(--data-table-radius,14px)] bg-[var(--data-table-surface,var(--card))] shadow-[0_0_0_1px_var(--data-table-border,rgb(0_0_0/0.07)),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_var(--data-table-border,rgb(255_255_255/0.08))] [--table-height:var(--data-table-row-height,2.75rem)] [--table-accent:var(--data-table-accent,var(--foreground))] @max-[40rem]/data-table:[&_[data-slot=table-container]]:[mask-image:none]">
      {#snippet children(state)}
        <TableContent {state} emptyTitle={taskText("No tasks match")} emptyDescription={taskText("Clear a filter or search for another task.")} />
      {/snippet}
    </parts.Content>
    <TableTools />
  </DataTable>
  {#if creating && board}<TaskSheet {board} onClose={() => (creating = false)} />{/if}
  {#if detail && board}
    {#key detail.id}<TaskSheet {board} task={detail} onClose={() => router.navigate(back, { replace: true })} />{/key}
  {/if}
</div>
