"use client"

import { CalendarDays, ChevronDown, GripVertical, LayoutGrid, ListChecks, MessageSquare, Paperclip, Plus } from "lucide-react"
import * as React from "react"

import { Badge, Roll } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Kanban, KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle, KanbanColumn,
  KanbanColumnBody, KanbanColumnCount, KanbanColumnHeader, KanbanColumnPicker, KanbanColumnTitle,
  KanbanDropIndicator, KanbanEmpty, KanbanList, KanbanViewport, useKanban, useKanbanState,
  type KanbanChangeDetails, type KanbanValue,
} from "@/components/ui/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"

import { boardColumns, TODAY, type Board, type Task } from "./data"
import { ErrorPage } from "./errors"
import { count, day } from "./format"
import { useLanguage, useT } from "./i18n"
import { Choice, icon, InlineLink, linkLook, PageHeader, pageStack, PeopleStack } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, me, useStore } from "./store"
import { TaskSheet } from "./tasks-sheet"
import { useStageTitle, useTaskText } from "./tasks-strings"

const priorities = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" } as const
const boardPath = (id: string) => `/tasks/boards/${encodeURIComponent(id)}`

function detailPath(task: Task, origin: string) {
  return `/tasks/${encodeURIComponent(task.id)}?${new URLSearchParams({ from: origin })}`
}

function currentAddress(router: ReturnType<typeof useRouter>) {
  return router.path + (router.query.size ? `?${router.query}` : "")
}

function TaskDate({ task }: { task: Task }) {
  const language = useLanguage()
  if (!task.dueAt) return <span className="text-muted-foreground">—</span>
  const overdue = task.status !== "done" && Date.parse(task.dueAt.slice(0, 10)) < TODAY
  const label = day(task.dueAt, language)
  return <time dateTime={task.dueAt} className={overdue ? "text-destructive" : "text-muted-foreground"}>{label}</time>
}

function TaskViews({ view }: { view: "board" | "todo" }) {
  const router = useRouter()
  const t = useT()
  return (
    <nav aria-label={t("Tasks")} className="flex items-center gap-1">
      <Button size="sm" variant={view === "board" ? "default" : "ghost"} render={<a {...linkProps(router, "/tasks")} aria-current={view === "board" ? "page" : undefined} />}>
        <LayoutGrid {...icon} />{t("Board")}
      </Button>
      <Button size="sm" variant={view === "todo" ? "default" : "ghost"} render={<a {...linkProps(router, "/tasks/todo")} aria-current={view === "todo" ? "page" : undefined} />}>
        <ListChecks {...icon} />{t("Todo")}
      </Button>
    </nav>
  )
}

function BoardColumnSelector({ board }: { board: Board }) {
  const api = useKanban()
  const activeColumn = useKanbanState((s) => s.activeColumn)
  const orders = useKanbanState((s) => s.value.cardOrder)
  const taskText = useTaskText()
  const stage = useStageTitle()
  const language = useLanguage()
  return (
    <KanbanColumnPicker className="mb-2 [&>[data-slot=select-trigger]]:w-full">
      <Choice label={taskText("Stage")} value={activeColumn || board.columns[0]?.id || null} onChange={(id) => api.showColumn(id)}
        options={board.columns.map((column) => ({ value: column.id, label: `${stage(column.title)} (${count(orders[column.id]?.length ?? 0, language)})` }))} />
    </KanbanColumnPicker>
  )
}

function TaskCard({ task, writable, origin }: { task: Task; writable: boolean; origin: string }) {
  const { state } = useStore()
  const router = useRouter()
  const taskText = useTaskText()
  const language = useLanguage()
  const people = task.assigneeIds.flatMap((id) => state.team.find((member) => member.id === id) ?? [])
  const checked = task.checklist.filter((item) => item.done).length
  return (
    <KanbanCard value={task.id} className="gap-2">
      {(task.labels.length > 0 || writable) && (
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {task.labels.slice(0, 2).map((label) => <Badge key={label} variant="secondary" className="max-w-full"><span className="truncate" dir="auto">{label}</span></Badge>)}
          </div>
          {writable && <KanbanCardHandle value={task.id} aria-label={taskText("Move {task}", { task: task.title })} className="ms-auto shrink-0 text-muted-foreground"><GripVertical {...icon} /></KanbanCardHandle>}
        </div>
      )}
      <KanbanCardTitle value={task.id} className="leading-tight">
        <Button variant="ghost" size="sm" className={`${linkLook} inline text-start whitespace-normal wrap-anywhere`}
          render={<a {...linkProps(router, detailPath(task, origin))} dir="auto" data-kanban-no-drag="" />}>
          {task.title}
        </Button>
      </KanbanCardTitle>
      <KanbanCardMeta value={task.id} className="flex min-h-6 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {task.dueAt && <span className="inline-flex items-center gap-1"><CalendarDays size={13} aria-hidden /><TaskDate task={task} /></span>}
          {task.checklist.length > 0 && <span aria-label={taskText("{done} of {total} checklist items complete", { done: checked, total: task.checklist.length })} className="inline-flex items-center gap-1"><ListChecks size={13} aria-hidden /><bdi dir="ltr">{count(checked, language)}/{count(task.checklist.length, language)}</bdi></span>}
          {task.comments.length > 0 && <span aria-label={taskText(task.comments.length === 1 ? "{count} comment" : "{count} comments", { count: task.comments.length })} className="inline-flex items-center gap-1"><MessageSquare size={13} aria-hidden />{count(task.comments.length, language)}</span>}
          {task.attachments.length > 0 && <span aria-label={taskText(task.attachments.length === 1 ? "{count} attachment" : "{count} attachments", { count: task.attachments.length })} className="inline-flex items-center gap-1"><Paperclip size={13} aria-hidden />{count(task.attachments.length, language)}</span>}
        </div>
        <PeopleStack people={people} className="ms-auto" />
      </KanbanCardMeta>
    </KanbanCard>
  )
}

function TaskBoard({ board, origin }: { board: Board; origin: string }) {
  const { actions, state } = useStore()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const language = useLanguage()
  const writable = can(state, "tasks:write")
  const items = state.tasks.filter((task) => task.boardId === board.id).sort((a, b) => a.position - b.position)
  const byId = new Map(items.map((task) => [task.id, task]))
  const value: KanbanValue = {
    columnOrder: board.columns.map((column) => column.id),
    columns: Object.fromEntries(board.columns.map((column) => [column.id, column])),
    cards: Object.fromEntries(items.map((task) => [task.id, { id: task.id, title: task.title }])),
    cardOrder: Object.fromEntries(board.columns.map((column) => [column.id, items.filter((task) => task.status === column.id).map((task) => task.id)])),
  }
  const move = (next: KanbanValue, { command }: KanbanChangeDetails) => {
    if (command.type !== "move-cards" || command.move.cardIds.length !== 1) return
    const [id] = command.move.cardIds
    const column = board.columns.find((candidate) => candidate.id === command.move.to.columnId)
    if (!column) return
    const ordered = next.cardOrder[column.id]
    const index = ordered.indexOf(id)
    if (index < 0) return
    const before = byId.get(ordered[index - 1])?.position
    const after = byId.get(ordered[index + 1])?.position
    const position = before === undefined ? (after ?? 100) - 100 : after === undefined ? before + 100 : (before + after) / 2
    actions.moveTask(id, column.id, position)
  }

  return (
    <Kanban label={board.title} value={value} onValueChange={move}
      instructions={taskText("Use the task grip to move a card. Press Space to pick up a card, use the arrow keys to move it, and press Space to drop.")}
      readOnly={!writable} allowCardDrag={writable} allowColumnDrag={false} selectable={false} density={state.appearance.density === "compact" ? "compact" : "comfortable"}
      className="min-w-0 [--kanban-column-width:max(12.25rem,calc((100%_-_3rem)/5))] [--kanban-list-height:min(60dvh,36rem)] [--kanban-card-padding:0.625rem]">
      <BoardColumnSelector board={board} />
      <KanbanViewport>
        {board.columns.map((column) => {
          const cardIds = value.cardOrder[column.id]
          const title = stage(column.title)
          const cards = taskText(cardIds.length === 1 ? "{count} card" : "{count} cards", { count: cardIds.length })
          const limit = value.columns[column.id].wipLimit
          return (
            <KanbanColumn key={column.id} value={column.id} className="border border-border/65">
              <KanbanColumnHeader value={column.id}>
                <span aria-hidden data-kanban-status-icon="" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: column.color }} />
                <KanbanColumnTitle value={column.id} render={<h2 />}>{title}</KanbanColumnTitle>
                <KanbanColumnCount value={column.id}
                  aria-label={limit === undefined ? cards : taskText("{cards}, limit {limit}", { cards, limit })}
                  className="ms-auto rounded-full bg-background px-1.5">
                  {({ projected, limit }) => {
                    const text = limit === undefined ? count(projected, language) : `${count(projected, language)} / ${count(limit, language)}`
                    return <><span className="sr-only">{text}</span><Roll text={text} className="[mask-image:none]" /></>
                  }}
                </KanbanColumnCount>
              </KanbanColumnHeader>
              <KanbanColumnBody value={column.id}>
                <KanbanList value={column.id} aria-label={taskText("Cards in {stage}", { stage: title })}>
                  {cardIds.map((id) => {
                    const task = byId.get(id)!
                    return <TaskCard key={id} task={task} writable={writable} origin={origin} />
                  })}
                </KanbanList>
                {!cardIds.length && <KanbanEmpty className="py-3">{taskText("No tasks in this stage")}</KanbanEmpty>}
              </KanbanColumnBody>
              <KanbanDropIndicator value={column.id} />
            </KanbanColumn>
          )
        })}
      </KanbanViewport>
    </Kanban>
  )
}

function TasksPage({ boardId, detail, origin }: { boardId?: string; detail?: Task; origin?: string }) {
  const router = useRouter()
  const { state } = useStore()
  const t = useT()
  const taskText = useTaskText()
  const [creating, setCreating] = React.useState(false)
  const board = boardId ? state.boards.find((item) => item.id === boardId) : state.boards[0]
  if (boardId && !board) return <ErrorPage code="404" />
  const items = state.tasks.filter((task) => task.boardId === board?.id)
  const back = origin ?? currentAddress(router)

  return (
    <div className={pageStack}>
      <PageHeader
        title={boardId && board ? <bdi>{board.title}</bdi> : t("Tasks")}
        back={boardId ? { to: "/tasks", label: t("Tasks") } : undefined}
        description={board ? taskText("{open} open · {done} complete", { open: items.filter((task) => task.status !== "done").length, done: items.filter((task) => task.status === "done").length }) : undefined}
        actions={board && can(state, "tasks:write") && <Button variant="primary" onClick={() => setCreating(true)}><Plus {...icon} /> {taskText("New task")}</Button>}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TaskViews view="board" />
        {board && (
          <Menu>
            <MenuTrigger render={<Button className="max-w-full" aria-label={`${t("Board")}: ${board.title}`} />}>
              <bdi className="truncate">{board.title}</bdi><ChevronDown {...icon} />
            </MenuTrigger>
            <MenuContent align="end" className="min-w-44">
              {state.boards.map((item) => <MenuItem key={item.id} render={<a {...linkProps(router, boardPath(item.id))} aria-current={board.id === item.id ? "page" : undefined} />}><bdi>{item.title}</bdi></MenuItem>)}
            </MenuContent>
          </Menu>
        )}
      </div>
      {board ? <TaskBoard key={board.id} board={board} origin={back} /> : (
        <Empty className="min-h-52 rounded-[14px] border border-dashed"><EmptyHeader><EmptyMedia variant="icon"><LayoutGrid {...icon} /></EmptyMedia><EmptyTitle>{taskText("No task boards yet")}</EmptyTitle></EmptyHeader></Empty>
      )}
      {creating && board && <TaskSheet board={board} onClose={() => setCreating(false)} />}
      {detail && board && <TaskSheet key={detail.id} task={detail} board={board} onClose={() => router.navigate(back, { replace: true })} />}
    </div>
  )
}

const todoFilters = ["status", "board", "due"] as const
const dueFilters = ["Overdue", "Today", "Upcoming", "No due date"] as const

function TodoPage({ detail, origin }: { detail?: Task; origin?: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const [creating, setCreating] = React.useState(false)
  const writable = can(state, "tasks:write")
  const back = origin ?? currentAddress(router)
  const query = new URLSearchParams(back.split("?")[1])
  const sortField = query.get("sort") ?? "due"
  const sort = { id: sortField.replace(/^-/, ""), direction: sortField.startsWith("-") ? "descending" as const : "ascending" as const }
  const mine = query.get("assignee") === "me"
  const member = me(state)
  const rows = mine ? state.tasks.filter((task) => !!member && task.assigneeIds.includes(member.id)) : state.tasks
  const board = detail ? state.boards.find((item) => item.id === detail.boardId) : state.boards[0]

  const columns: DataTableColumnDef<Task>[] = [
    ...(writable ? [{
      id: "complete", header: taskText("Done"), hideable: false, sortable: false,
      accessor: (task: Task) => task.status === "done",
      cell: (task: Task) => <Checkbox checked={task.status === "done"} aria-label={taskText(task.status === "done" ? "Reopen {task}" : "Complete {task}", { task: task.title })}
        onCheckedChange={(checked) => actions.setTaskCompleted(task.id, checked === true)} />,
    }] : []),
    {
      id: "title", header: t("Task"), accessor: (task) => task.title, searchable: true, hideable: false,
      cell: (task) => (
        <div className="flex min-w-0 flex-col">
          <InlineLink to={detailPath(task, back)} className="max-w-48 self-start whitespace-normal text-start wrap-anywhere sm:max-w-sm"><bdi className={task.status === "done" ? "font-medium text-muted-foreground line-through decoration-muted-foreground/60" : undefined}>{task.title}</bdi></InlineLink>
          <bdi className="max-w-48 truncate text-xs text-muted-foreground @min-[30rem]/data-table:hidden">
            {state.boards.find((item) => item.id === task.boardId)?.title}
          </bdi>
        </div>
      ),
    },
    {
      id: "board", header: t("Board"), accessor: "boardId",
      sortValue: (task) => state.boards.find((item) => item.id === task.boardId)?.title ?? "",
      hideBelow: "sm", filter: { options: state.boards.map((item) => ({ value: item.id, label: item.title })) },
      cell: (task) => <InlineLink to={boardPath(task.boardId)}>{state.boards.find((item) => item.id === task.boardId)?.title ?? "—"}</InlineLink>,
    },
    {
      id: "status", header: t("Status"), accessor: (task) => boardColumns.find((column) => column.id === task.status)?.title ?? task.status,
      hideBelow: "sm", filter: { options: boardColumns.map((column) => ({ value: column.title, label: stage(column.title) })) },
      cell: (task) => <Badge variant={task.status === "done" ? "success" : "secondary"}>{stage(boardColumns.find((column) => column.id === task.status)?.title ?? task.status)}</Badge>,
    },
    {
      id: "due", header: taskText("Due"), accessor: (task) => {
        if (!task.dueAt) return "No due date"
        const target = Date.parse(task.dueAt.slice(0, 10))
        return target < TODAY ? (task.status === "done" ? "" : "Overdue") : target === TODAY ? "Today" : "Upcoming"
      },
      sortValue: (task) => task.dueAt ?? "9999",
      filter: { options: dueFilters.map((value) => ({ value, label: taskText(value) })) }, cell: (task) => <TaskDate task={task} />,
    },
    {
      id: "priority", header: taskText("Priority"), accessor: (task) => priorities[task.priority], hideBelow: "md",
      cell: (task) => <Badge variant={task.priority === "urgent" ? "destructive" : "outline"}>{taskText(priorities[task.priority])}</Badge>,
    },
    {
      id: "assignees", header: taskText("Assignees"), hideBelow: "md", searchable: true,
      accessor: (task) => task.assigneeIds.map((id) => state.team.find((person) => person.id === id)?.name ?? "").filter(Boolean).join(", "),
    },
  ]

  return (
    <div className={pageStack}>
      <PageHeader title={t("Todo")} description={taskText("Find tasks across all boards and check off finished work.")}
        actions={board && writable && <Button variant="primary" onClick={() => setCreating(true)}><Plus {...icon} /> {taskText("New task")}</Button>} />
      <TaskViews view="todo" />
      <DataTable<Task> label={t("Todo")} data={rows} columns={columns} selectable={false} getRowId={(task) => task.id}
        search={query.get("q") ?? ""} searchPlaceholder={taskText("Search tasks")}
        onSearchChange={(next) => router.setQuery({ q: next || null, page: null }, { replace: true })}
        filters={Object.fromEntries(todoFilters.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []]))}
        onFiltersChange={(next) => router.setQuery({ ...Object.fromEntries(todoFilters.map((key) => [key, next[key]?.join(",") || null])), page: null }, { replace: true })}
        sort={sort} onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null }, { replace: true })}
        page={Math.max(1, Number(query.get("page")) || 1)}
        onPageChange={(next) => router.setQuery({ page: next > 1 ? String(next) : null }, { replace: true })}
        defaultPageSize={12} pageSizes={[12, 24, 48]}
        toolbar={<Button size="sm" variant={mine ? "default" : "ghost"} aria-pressed={mine} onClick={() => router.setQuery({ assignee: mine ? null : "me", page: null })}>{taskText("Assigned to me")}</Button>}
        emptyTitle={taskText("No tasks match")} emptyDescription={taskText("Clear a filter or search for another task.")} />
      {creating && board && <TaskSheet board={board} onClose={() => setCreating(false)} />}
      {detail && board && <TaskSheet key={detail.id} board={board} task={detail} onClose={() => router.navigate(back, { replace: true })} />}
    </div>
  )
}

function TaskPage({ id, from }: { id: string; from: string | null }) {
  const { state } = useStore()
  const task = state.tasks.find((item) => item.id === id)
  const board = task && state.boards.find((item) => item.id === task.boardId)
  if (!task || !board) return <ErrorPage code="404" />
  const path = from?.split("?")[0]
  if (path === "/tasks/todo") return <TodoPage detail={task} origin={from!} />
  const to = boardPath(board.id)
  const fromBoard = path === to || (path === "/tasks" && state.boards[0]?.id === board.id)
  return <TasksPage boardId={path === "/tasks" && fromBoard ? undefined : board.id} detail={task} origin={fromBoard ? from! : to} />
}

export const tasksRoutes: RouteDef[] = [
  { pattern: "/tasks", title: "Tasks", permission: "tasks:read", render: () => <TasksPage /> },
  { pattern: "/tasks/todo", title: "Todo", permission: "tasks:read", render: () => <TodoPage /> },
  { pattern: "/tasks/boards/:id", title: "Board", permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Board" }], render: ({ params }) => <TasksPage key={params.id} boardId={params.id} /> },
  { pattern: "/tasks/:id", title: "Task", permission: "tasks:read", crumbs: () => [{ label: "Tasks", to: "/tasks" }, { label: "Task" }], render: ({ params, query }) => <TaskPage id={params.id} from={query.get("from")} /> },
]
