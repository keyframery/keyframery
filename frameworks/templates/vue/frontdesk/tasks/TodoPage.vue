<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, h, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { DataTable, DataTableContent, type DataTableColumnDef, type DataTableFilterValues, type DataTableSort } from "@/components/keyframery/data-table"

import { boardColumns, TODAY, type Task } from "../data"
import { useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { useRouter } from "../router"
import { can, me, useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import { boardPath, currentAddress, detailPath, priorities } from "../tasks"
import { useStageTitle, useTaskText } from "../tasks-strings"
import TaskDate from "./TaskDate.vue"
import TaskSheet from "./TaskSheet.vue"
import TaskViews from "./TaskViews.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ detail?: Task; origin?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const taskText = useTaskText()
const stage = useStageTitle()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const creating = ref(false)
const writable = computed(() => can(state, "tasks:write"))
const back = computed(() => props.origin ?? currentAddress(router))
const query = computed(() => new URLSearchParams(back.value.split("?")[1]))
const sort = computed<DataTableSort>(() => {
  const field = query.value.get("sort") ?? "due"
  return { id: field.replace(/^-/, ""), direction: field.startsWith("-") ? "descending" : "ascending" }
})
const mine = computed(() => query.value.get("assignee") === "me")
const rows = computed(() => {
  if (!mine.value) return state.tasks
  const member = me(state)
  return member ? state.tasks.filter((task) => task.assigneeIds.includes(member.id)) : []
})
const board = computed(() => props.detail ? state.boards.find((item) => item.id === props.detail?.boardId) : state.boards[0])
const todoFilters = ["status", "board", "due"] as const
const dueFilters = ["Overdue", "Today", "Upcoming", "No due date"] as const
const filters = computed(() => Object.fromEntries(todoFilters.map((key) => [key, query.value.get(key)?.split(",").filter(Boolean) ?? []])))
const page = computed(() => Math.max(1, Number(query.value.get("page")) || 1))
const boardTitle = (task: Task) => state.boards.find((item) => item.id === task.boardId)?.title
const statusTitle = (task: Task) => boardColumns.find((column) => column.id === task.status)?.title ?? task.status

function setFilters(next: DataTableFilterValues) {
  router.setQuery({ ...Object.fromEntries(todoFilters.map((key) => [key, next[key]?.join(",") || null])), page: null }, { replace: true })
}

function setSort(next: DataTableSort | null) {
  router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })
}

const columns = computed<DataTableColumnDef<Task>[]>(() => {
  const result: DataTableColumnDef<Task>[] = [
    {
      id: "title", header: t("Task"), accessor: (task) => task.title, searchable: true, hideable: false,
      cell: (task) => h("div", { class: "flex min-w-0 flex-col" }, [
        h(InlineLink, { to: detailPath(task, back.value), class: "max-w-48 self-start whitespace-normal text-start wrap-anywhere sm:max-w-sm" }, {
          default: () => h("bdi", { class: task.status === "done" ? "font-medium text-muted-foreground line-through decoration-muted-foreground/60" : undefined }, task.title),
        }),
        h("bdi", { class: "max-w-48 truncate text-xs text-muted-foreground @min-[30rem]/data-table:hidden" }, boardTitle(task)),
      ]),
    },
    {
      id: "board", header: t("Board"), accessor: "boardId",
      sortValue: (task) => boardTitle(task) ?? "",
      hideBelow: "sm", filter: { options: state.boards.map((item) => ({ value: item.id, label: item.title })) },
      cell: (task) => h(InlineLink, { to: boardPath(task.boardId) }, { default: () => boardTitle(task) ?? "—" }),
    },
    {
      id: "status", header: t("Status"), accessor: statusTitle, hideBelow: "sm",
      filter: { options: boardColumns.map((column) => ({ value: column.title, label: stage(column.title) })) },
      cell: (task) => h(Badge, { variant: task.status === "done" ? "success" : "secondary" }, { default: () => stage(statusTitle(task)) }),
    },
    {
      id: "due", header: taskText("Due"), accessor: (task) => {
        if (!task.dueAt) return "No due date"
        const target = Date.parse(task.dueAt.slice(0, 10))
        return target < TODAY ? (task.status === "done" ? "" : "Overdue") : target === TODAY ? "Today" : "Upcoming"
      },
      sortValue: (task) => task.dueAt ?? "9999",
      filter: { options: dueFilters.map((value) => ({ value, label: taskText(value) })) },
      cell: (task) => h(TaskDate, { task }),
    },
    {
      id: "priority", header: taskText("Priority"), accessor: (task) => priorities[task.priority], hideBelow: "md",
      cell: (task) => h(Badge, { variant: task.priority === "urgent" ? "destructive" : "outline" }, { default: () => taskText(priorities[task.priority]) }),
    },
    {
      id: "assignees", header: taskText("Assignees"), hideBelow: "md", searchable: true,
      accessor: (task) => task.assigneeIds.map((id) => state.team.find((person) => person.id === id)?.name ?? "").filter(Boolean).join(", "),
    },
  ]
  if (writable.value) result.unshift({
    id: "complete", header: taskText("Done"), hideable: false, sortable: false,
    accessor: (task) => task.status === "done",
    cell: (task) => h(Checkbox, {
      checked: task.status === "done",
      "aria-label": taskText(task.status === "done" ? "Reopen {task}" : "Complete {task}", { task: task.title }),
      onCheckedChange: (checked: unknown) => actions.setTaskCompleted(task.id, checked === true),
    }),
  })
  return result
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Todo')" :description="taskText('Find tasks across all boards and check off finished work.')">
      <template v-if="board && writable" #actions>
        <Button variant="primary" @click="creating = true"><Plus v-bind="icon" /> {{ taskText("New task") }}</Button>
      </template>
    </PageHeader>
    <TaskViews view="todo" />
    <DataTable :label="t('Todo')" :data="rows" :columns="columns" :selectable="false" :get-row-id="(task) => task.id"
      :search="query.get('q') ?? ''" :on-search-change="(next: string) => router.setQuery({ q: next || null, page: null }, { replace: true })"
      :filters="filters" :on-filters-change="setFilters" :sort="sort" :on-sort-change="setSort"
      :page="page" :on-page-change="(next: number) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })"
      :default-page-size="12" :page-sizes="[12, 24, 48]">
      <DataTableToolbar :search-placeholder="taskText('Search tasks')">
        <Button size="sm" :variant="mine ? 'default' : 'ghost'" :aria-pressed="mine" @click="router.setQuery({ assignee: mine ? null : 'me', page: null })">{{ taskText("Assigned to me") }}</Button>
      </DataTableToolbar>
      <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="taskText('No tasks match')" :empty-description="taskText('Clear a filter or search for another task.')" />
      <DataTableFooter />
    </DataTable>
    <TaskSheet v-if="creating && board" :board="board" @close="creating = false" />
    <TaskSheet v-if="detail && board" :key="detail.id" :board="board" :task="detail" @close="router.navigate(back, { replace: true })" />
  </div>
</template>
