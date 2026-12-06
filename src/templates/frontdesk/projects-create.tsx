"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/ui/date-picker"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { iso, NOW, onDay, type Project } from "./data"
import { useLanguage, useT } from "./i18n"
import { Choice, LabelledField } from "./kit"
import { projectPath, projectStatuses } from "./projects-kit"
import { useProjectsT } from "./projects-strings"
import { useRouter } from "./router"
import { me, useStore } from "./store"

type ProjectField = "name" | "leadId" | "startAt" | "dueAt"

function ProjectDateField({ label, value, onChange }: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
}) {
  const language = useLanguage()
  const t = useProjectsT()
  return (
    <DatePicker locale={language} value={value} onValueChange={(next) => onChange(typeof next === "string" ? next : null)}>
      <DatePickerField>
        <DatePickerInput aria-label={label} />
        <DatePickerTrigger aria-label={t("Open date picker")} />
      </DatePickerField>
      <DatePickerContent aria-label={label}>
        <CalendarHeader>
          <CalendarPrevious aria-label={t("Previous month")} />
          <CalendarHeading />
          <CalendarNext aria-label={t("Next month")} />
        </CalendarHeader>
        <CalendarGrid />
      </DatePickerContent>
    </DatePicker>
  )
}

export function CreateProjectDialog({ onClose }: { onClose: () => void }) {
  const t = useProjectsT()
  const ui = useT()
  const router = useRouter()
  const { state, actions } = useStore()
  const creator = me(state)
  const leads = state.team.filter(({ status }) => status === "active")
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [leadId, setLeadId] = React.useState(creator?.id ?? leads[0]?.id ?? "")
  const [status, setStatus] = React.useState<Project["status"]>("planning")
  const [startAt, setStartAt] = React.useState<string | null>(onDay().slice(0, 10))
  const [dueAt, setDueAt] = React.useState<string | null>(onDay(14).slice(0, 10))
  const [errors, setErrors] = React.useState<Partial<Record<ProjectField, string>>>({})
  const [submitError, setSubmitError] = React.useState(false)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!name.trim()) next.name = t("Enter a project name.")
    if (!leads.some(({ id }) => id === leadId)) next.leadId = t("Choose a project lead.")
    if (!startAt || !Number.isFinite(Date.parse(startAt))) next.startAt = t("Choose a start date.")
    if (!dueAt || !Number.isFinite(Date.parse(dueAt))) next.dueAt = t("Choose a due date.")
    else if (startAt && dueAt < startAt) next.dueAt = t("The due date must be on or after the start date.")
    setErrors(next)
    setSubmitError(false)
    if (Object.keys(next).length || !startAt || !dueAt) return
    try {
      const project = actions.createProject({
        name: name.trim(), description: description.trim(), leadId, status,
        color: `var(--chart-${state.projects.length % 5 + 1})`,
        memberIds: creator && creator.id !== leadId ? [leadId, creator.id] : [leadId],
        startAt: iso(Date.parse(startAt)), dueAt: iso(Date.parse(dueAt)),
        createdAt: iso(Math.max(Date.now(), NOW)),
      })
      onClose()
      router.navigate(projectPath(project.id))
    } catch {
      setSubmitError(true)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:520px]">
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <DialogHeader className="pr-0">
            <DialogTitle>{t("New project")}</DialogTitle>
            <DialogDescription>{t("Set a lead and schedule for the new project.")}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Project name")} name="name" error={errors.name}>
            <Input dir="auto" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
          </LabelledField>
          <LabelledField label={t("Description")} name="description">
            <Textarea dir="auto" maxLength={1000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          </LabelledField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <LabelledField label={t("Project lead")} error={errors.leadId}>
              <Choice label={t("Project lead")} value={leadId || null} onChange={setLeadId} options={leads.map(({ id, name }) => ({ value: id, label: name }))} />
            </LabelledField>
            <LabelledField label={ui("Status")}>
              <Choice
                label={ui("Status")} value={status} onChange={(value) => setStatus(value as Project["status"])}
                options={Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))}
              />
            </LabelledField>
            <LabelledField label={t("Start date")} error={errors.startAt}>
              <ProjectDateField label={t("Start date")} value={startAt} onChange={setStartAt} />
            </LabelledField>
            <LabelledField label={ui("Due date")} error={errors.dueAt}>
              <ProjectDateField label={ui("Due date")} value={dueAt} onChange={setDueAt} />
            </LabelledField>
          </div>
          {submitError && <p role="alert" className="text-[13px] text-destructive">{t("The project could not be created.")}</p>}
          <DialogFooter>
            <DialogClose>{ui("Cancel")}</DialogClose>
            <Button type="submit" variant="primary">{t("Create project")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
