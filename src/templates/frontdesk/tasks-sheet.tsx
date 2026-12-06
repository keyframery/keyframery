"use client"

import { Download, FileText, Paperclip, Plus, X } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
  ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxItemText, ComboboxList, ComboboxTrigger,
} from "@/components/ui/combobox"
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/ui/date-picker"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/ui/file-input"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

import type { Attachment, Board, Task, TaskStatus } from "./data"
import { useFileSize } from "./files-strings"
import { localeForLanguage } from "./format"
import { useLanguage, useT } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PersonAvatar } from "./kit"
import { ATTACHMENT_SIZE_LIMIT, ATTACHMENTS_PER_TASK, can, localUrl, toaster, useStore } from "./store"
import { useStageTitle, useTaskText } from "./tasks-strings"

const priorityOptions = [
  { value: "low", label: "Low" }, { value: "normal", label: "Normal" },
  { value: "high", label: "High" }, { value: "urgent", label: "Urgent" },
] as const
function LocalDate({ value, className }: { value: string; className?: string }) {
  const language = useLanguage()
  const label = new Intl.DateTimeFormat(localeForLanguage(language), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value))
  return <time dateTime={value} className={className}>{label}</time>
}

const tabBody = "mt-4 flex min-w-0 flex-col gap-4 text-[13px] [&[hidden]]:hidden"

function Assignees({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const { state } = useStore()
  const taskText = useTaskText()
  const people = state.team.filter((person) => person.status === "active")
  return (
    <Combobox<string, true> multiple value={ids} onValueChange={(value) => onChange(value ?? [])} autoHighlight>
      <ComboboxControl>
        <ComboboxChips>
          {ids.map((id) => {
            const name = state.team.find((person) => person.id === id)?.name ?? taskText("Former teammate")
            return <ComboboxChip key={id} value={id}><bdi>{name}</bdi><ComboboxChipRemove aria-label={taskText("Remove {name}", { name })} /></ComboboxChip>
          })}
          <ComboboxInput aria-label={taskText("Assignees")} placeholder={taskText(ids.length ? "Add assignee" : "Choose teammates")} />
        </ComboboxChips>
        <ComboboxTrigger aria-label={taskText("Show teammates")} />
      </ComboboxControl>
      <ComboboxContent align="start">
        <ComboboxEmpty>{taskText("No teammates found")}</ComboboxEmpty>
        <ComboboxList>
          {people.map((person) => (
            <ComboboxItem key={person.id} value={person.id} label={person.name} keywords={[person.email]}>
              <PersonAvatar person={person} /><ComboboxItemText><bdi>{person.name}</bdi></ComboboxItemText><ComboboxItemIndicator />
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function TaskFields({ board, task, onCreated }: { board: Board; task?: Task; onCreated: () => void }) {
  const { state, actions } = useStore()
  const language = useLanguage()
  const t = useT()
  const taskText = useTaskText()
  const stage = useStageTitle()
  const writable = can(state, "tasks:write")
  const [boardId, setBoard] = React.useState(board.id)
  const selectedBoard = state.boards.find((item) => item.id === boardId) ?? board
  const [title, setTitle] = React.useState(task?.title ?? "")
  const [description, setDescription] = React.useState(task?.description ?? "")
  const [status, setStatus] = React.useState<TaskStatus>(task?.status ?? "todo")
  const [priority, setPriority] = React.useState<Task["priority"]>(task?.priority ?? "normal")
  const [due, setDue] = React.useState<string | null>(task?.dueAt?.slice(0, 10) ?? null)
  const [assigneeIds, setAssignees] = React.useState(task?.assigneeIds ?? [])
  const [labels, setLabels] = React.useState(task?.labels.join(", ") ?? "")
  const [titleError, setTitleError] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  if (!writable && task) {
    return (
      <div className="flex flex-col gap-4 text-[13px]">
        <p dir="auto" className="whitespace-pre-wrap wrap-anywhere">{task.description || taskText("No description")}</p>
        <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border p-4">
          <div><dt className="text-muted-foreground">{taskText("Status")}</dt><dd>{stage(board.columns.find((column) => column.id === task.status)?.title ?? task.status)}</dd></div>
          <div><dt className="text-muted-foreground">{taskText("Priority")}</dt><dd>{taskText(priorityOptions.find((item) => item.value === task.priority)?.label ?? "Normal")}</dd></div>
          <div><dt className="text-muted-foreground">{taskText("Due date")}</dt><dd>{task.dueAt ? <LocalDate value={task.dueAt} /> : taskText("No due date")}</dd></div>
          <div><dt className="text-muted-foreground">{taskText("Assignees")}</dt><dd>{task.assigneeIds.map((id) => state.team.find((member) => member.id === id)?.name).filter(Boolean).join(", ") || taskText("Unassigned")}</dd></div>
        </dl>
        {task.labels.length > 0 && <div className="flex flex-wrap gap-1">{task.labels.map((label) => <Badge key={label} variant="secondary">{label}</Badge>)}</div>}
      </div>
    )
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setTitleError(taskText("Enter a task title."))
      return
    }
    const now = new Date().toISOString()
    try {
      const fields = {
        title: title.trim(), description: description.trim(), status, priority, assigneeIds,
        labels: [...new Set(labels.split(",").map((label) => label.trim()).filter(Boolean))],
        dueAt: due ? new Date(`${due}T09:00:00Z`).toISOString() : undefined,
        completedAt: status === "done" ? task?.completedAt ?? now : undefined,
      }
      if (task) {
        actions.updateTask(task.id, fields)
        setError(null)
      } else {
        const position = Math.max(0, ...state.tasks.filter((row) => row.boardId === selectedBoard.id && row.status === status).map((row) => row.position)) + 100
        actions.createTask({
          ...fields, boardId: selectedBoard.id, projectId: selectedBoard.projectId, position,
          checklist: [], comments: [], attachments: [], createdAt: now,
        })
        onCreated()
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : taskText("The task could not be saved."))
    }
  }

  return (
    <form className="flex min-w-0 flex-col gap-4" onSubmit={submit}>
      {!task && <LabelledField label={t("Board")}><Choice label={t("Board")} value={selectedBoard.id} options={state.boards.map((item) => ({ value: item.id, label: item.title }))}
        onChange={(id) => {
          setBoard(id)
          const next = state.boards.find((item) => item.id === id)
          if (next && !next.columns.some((item) => item.id === status) && next.columns[0]) setStatus(next.columns[0].id)
        }} /></LabelledField>}
      <LabelledField label={taskText("Title")} error={titleError}><Input value={title} maxLength={160} dir="auto" onChange={(event) => { setTitle(event.target.value); setTitleError(null) }} /></LabelledField>
      <LabelledField label={taskText("Description")}><Textarea className="min-h-20" value={description} maxLength={4000} dir="auto" onChange={(event) => setDescription(event.target.value)} /></LabelledField>
      <div className="grid grid-cols-2 gap-3">
        <LabelledField label={t("Status")}><Choice label={t("Status")} value={status} onChange={(value) => {
          const column = selectedBoard.columns.find((item) => item.id === value)
          if (column) setStatus(column.id)
        }} options={selectedBoard.columns.map((item) => ({ value: item.id, label: stage(item.title) }))} /></LabelledField>
        <LabelledField label={taskText("Priority")}><Choice label={taskText("Priority")} value={priority} onChange={(value) => setPriority(value as Task["priority"])} options={priorityOptions.map((option) => ({ ...option, label: taskText(option.label) }))} /></LabelledField>
      </div>
      <LabelledField label={t("Due date")} name="task-due">
        <div className="flex min-w-0 items-center gap-2">
          <DatePicker value={due} locale={language} onValueChange={(value) => setDue(typeof value === "string" ? value : null)}>
            <DatePickerField className="flex-1">
              <DatePickerInput aria-label={t("Due date")} />
              <DatePickerTrigger />
            </DatePickerField>
            <DatePickerContent>
              <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
              <CalendarGrid />
            </DatePickerContent>
          </DatePicker>
          {due && <Button variant="ghost" size="icon-sm" aria-label={taskText("Clear due date")} onClick={() => setDue(null)}><X {...icon} /></Button>}
        </div>
      </LabelledField>
      <LabelledField label={taskText("Assignees")}><Assignees ids={assigneeIds} onChange={setAssignees} /></LabelledField>
      <LabelledField label={taskText("Labels")} hint={taskText("Separate labels with commas.")}>
        <Input dir="auto" value={labels} maxLength={180} placeholder={taskText("Operations, Release")} onChange={(event) => setLabels(event.target.value)} />
      </LabelledField>
      {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
      <Button type="submit" variant="primary" className="self-start">{taskText(task ? "Save changes" : "Create task")}</Button>
    </form>
  )
}

function TaskChecklist({ task, writable }: { task: Task; writable: boolean }) {
  const { actions } = useStore()
  const taskText = useTaskText()
  const [added, setAdded] = React.useState("")
  const completed = task.checklist.filter((item) => item.done).length
  return (
    <>
      <p className="text-muted-foreground">{taskText("{done} of {total} complete", { done: completed, total: task.checklist.length })}</p>
      {task.checklist.length > 0 && <ul className="divide-y divide-border rounded-xl border border-border">
        {task.checklist.map((item) => (
          <li key={item.id} className="flex min-h-11 items-center gap-3 px-3 py-2">
            <Checkbox aria-label={item.title} checked={item.done} readOnly={!writable} onCheckedChange={(done) => actions.setTaskChecklistItem(task.id, item.id, done === true)} />
            <span dir="auto" className={item.done ? "text-muted-foreground line-through" : undefined}>{item.title}</span>
          </li>
        ))}
      </ul>}
      {writable && (
        <form className="flex items-center gap-2" onSubmit={(event) => {
          event.preventDefault()
          if (!added.trim()) return
          actions.updateTask(task.id, { checklist: [...task.checklist, { id: crypto.randomUUID(), title: added.trim(), done: false }] })
          setAdded("")
        }}>
          <Input aria-label={taskText("New checklist item")} placeholder={taskText("New checklist item")} value={added} maxLength={160} onChange={(event) => setAdded(event.target.value)} />
          <Button type="submit" disabled={!added.trim()}><Plus {...icon} /> {taskText("Add")}</Button>
        </form>
      )}
    </>
  )
}

function TaskComments({ task, writable }: { task: Task; writable: boolean }) {
  const { state, actions } = useStore()
  const taskText = useTaskText()
  const [body, setBody] = React.useState("")
  return (
    <>
      {task.comments.length ? <ul className="divide-y divide-border rounded-xl border border-border">
        {task.comments.map((comment) => {
          const person = state.team.find((item) => item.id === comment.authorId)
          return (
            <li key={comment.id} className="flex items-start gap-3 p-3">
              <PersonAvatar person={person} />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold"><bdi>{person?.name ?? taskText("Former teammate")}</bdi></span>
                  <LocalDate value={comment.at} className="text-xs text-muted-foreground" />
                </div>
                <p dir="auto" className="whitespace-pre-wrap wrap-anywhere">{comment.body}</p>
              </div>
            </li>
          )
        })}
      </ul> : <p className="text-muted-foreground">{taskText("No comments yet")}</p>}
      {writable && (
        <form className="flex flex-col gap-2" onSubmit={(event) => {
          event.preventDefault()
          if (!body.trim()) return
          actions.addTaskComment(task.id, body.trim())
          setBody("")
        }}>
          <LabelledField label={taskText("Comment")}><Textarea dir="auto" value={body} maxLength={4000} onChange={(event) => setBody(event.target.value)} /></LabelledField>
          <Button type="submit" className="self-start" disabled={!body.trim()}>{taskText("Post comment")}</Button>
        </form>
      )}
    </>
  )
}

function TaskAttachments({ task, writable }: { task: Task; writable: boolean }) {
  const { state, actions } = useStore()
  const taskText = useTaskText()
  const formatFileSize = useFileSize()
  const [removing, setRemoving] = React.useState<Attachment | null>(null)
  const [files, setFiles] = React.useState<File[]>([])
  const [uploadError, setUploadError] = React.useState<string | null>(null)
  const slots = Math.max(0, ATTACHMENTS_PER_TASK - task.attachments.length)
  const attach = () => {
    if (!files.length || files.length > slots) return
    const additions = files.map((file) => ({ id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size, url: URL.createObjectURL(file) }))
    try {
      actions.updateTask(task.id, { attachments: [...task.attachments, ...additions] })
      setFiles([])
      setUploadError(null)
    } catch (error) {
      additions.forEach((attachment) => URL.revokeObjectURL(attachment.url))
      toaster.error(error instanceof Error ? error.message : taskText("Could not attach files."))
    }
  }
  return (
    <>
      {task.attachments.length ? <ul className="divide-y divide-border rounded-xl border border-border">
        {task.attachments.map((attachment) => (
          <li key={attachment.id} className="flex min-w-0 items-center gap-3 px-3 py-2">
            <FileText {...icon} className="shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              {attachment.fileId && can(state, "files:read") ?
                <InlineLink className="max-w-full truncate" to={`/files/${encodeURIComponent(attachment.fileId)}`}>{attachment.name}</InlineLink> :
                <p className="truncate font-medium" dir="auto" title={attachment.name}>{attachment.name}</p>}
              <p className="text-xs text-muted-foreground">{formatFileSize(attachment.size)}</p>
            </div>
            {localUrl(attachment.url) && <Button variant="ghost" size="icon-sm" aria-label={taskText("Download {name}", { name: attachment.name })} render={<a href={localUrl(attachment.url)} download={attachment.name} />}><Download {...icon} /></Button>}
            {writable && <Button variant="ghost" size="icon-sm" aria-label={taskText("Remove {name}", { name: attachment.name })} onClick={() => setRemoving(attachment)}><X {...icon} /></Button>}
          </li>
        ))}
      </ul> : <p className="text-muted-foreground">{taskText("No attachments yet")}</p>}
      {writable && slots > 0 && (
        <FileInput multiple value={files} maxSize={ATTACHMENT_SIZE_LIMIT} maxFiles={slots}
          onValueChange={(value) => { setFiles(value); setUploadError(null) }}
          onReject={() => setUploadError(taskText("Use files under 10 MB and attach up to 12 files per task."))}>
          <FileInputDropzone className="gap-2 px-3 py-4">
            <FileInputTrigger><Paperclip {...icon} /> {taskText("Choose files")}</FileInputTrigger>
            <p className="text-xs text-muted-foreground">{taskText("Or drop files here. Up to 10 MB per file.")}</p>
          </FileInputDropzone>
          {files.length > 0 && <div className="flex min-w-0 flex-wrap items-center gap-2">
            <p className="basis-full text-xs text-muted-foreground wrap-anywhere">{files.map((file) => file.name).join(", ")}</p>
            <Button variant="primary" onClick={attach}>{files.length === 1 ? taskText("Attach file") : taskText("Attach {count} files", { count: files.length })}</Button>
            <Button variant="ghost" onClick={() => { setFiles([]); setUploadError(null) }}>{taskText("Clear")}</Button>
          </div>}
          {uploadError && <p role="alert" className="text-xs text-destructive">{uploadError}</p>}
        </FileInput>
      )}
      <AlertDialog open={removing !== null} onOpenChange={(open) => { if (!open) setRemoving(null) }}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{taskText("Remove attachment?")}</AlertDialogTitle>
            <AlertDialogDescription>{taskText("{name} will be removed from this task.", { name: removing?.name ?? "" })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="default" />}>{taskText("Cancel")}</AlertDialogClose>
            <Button variant="destructive" data-agent-confirm="Remove this attachment from the task" onClick={() => {
              if (!removing) return
              actions.removeTaskAttachment(task.id, removing.id)
              setRemoving(null)
            }}>{taskText("Remove attachment")}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export function TaskSheet({ task, board, onClose }: { task?: Task; board: Board; onClose: () => void }) {
  const { state } = useStore()
  const t = useT()
  const taskText = useTaskText()
  const writable = can(state, "tasks:write")
  return (
    <Drawer open onOpenChange={(open) => { if (!open) onClose() }} side="end">
      <DrawerBackdrop />
      <DrawerContent className="overflow-hidden [--drawer-width:460px] max-sm:data-[side=left]:w-[calc(100vw-16px)] max-sm:data-[side=right]:w-[calc(100vw-16px)]">
        <DrawerHeader className="shrink-0 flex-row items-start justify-between gap-3 border-b border-border px-5 pt-5 pb-4">
          <div className="min-w-0 space-y-1">
            <DrawerTitle className="wrap-anywhere" dir="auto">{task?.title ?? taskText("New task")}</DrawerTitle>
            <DrawerDescription dir="auto">{task ? board.title : taskText("Add an item to a task board.")}</DrawerDescription>
          </div>
          <Button variant="ghost" size="icon-sm" className="shrink-0" aria-label={taskText("Close")} onClick={onClose}><X {...icon} /></Button>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {task ? <Tabs defaultValue="details" className="w-full min-w-0">
            <TabsList aria-label={t("Task")} className="max-w-full overflow-x-auto [scrollbar-width:none] max-sm:[&_[role=tab]]:px-2 max-sm:[&_[data-slot=tabs-indicator]]:hidden max-sm:[&_[aria-selected=true]]:bg-background max-sm:[&_[aria-selected=true]]:text-foreground rtl:[&_[data-slot=tabs-indicator]]:hidden rtl:[&_[aria-selected=true]]:bg-background rtl:[&_[aria-selected=true]]:text-foreground">
              <TabsTab value="details">{taskText("Details")}</TabsTab>
              <TabsTab value="checklist">{taskText("Checklist")}</TabsTab>
              <TabsTab value="comments">{taskText("Comments")}</TabsTab>
              <TabsTab value="attachments">{taskText("Attachments")}</TabsTab>
            </TabsList>
            <TabsPanel value="details" className={tabBody} keepMounted><TaskFields board={board} task={task} onCreated={onClose} /></TabsPanel>
            <TabsPanel value="checklist" className={tabBody}><TaskChecklist task={task} writable={writable} /></TabsPanel>
            <TabsPanel value="comments" className={tabBody}><TaskComments task={task} writable={writable} /></TabsPanel>
            <TabsPanel value="attachments" className={tabBody}><TaskAttachments task={task} writable={writable} /></TabsPanel>
          </Tabs> : <TaskFields board={board} onCreated={onClose} />}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
