<script lang="ts">
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "$lib/components/keyframery/date-picker"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { iso, NOW, onDay, type Project } from "./data"
  import { useLanguage, useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { projectPath, projectStatuses } from "./projects-kit"
  import { useProjectsT } from "./projects-strings"
  import { useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  type ProjectField = "name" | "leadId" | "startAt" | "dueAt"

  let { onClose }: { onClose: () => void } = $props()
  const t = useProjectsT()
  const ui = useT()
  const language = useLanguage()
  const router = useRouter()
  const store = useStore()
  let creator = $derived(me(store.state))
  let leads = $derived(store.state.team.filter(({ status }) => status === "active"))
  let name = $state("")
  let description = $state("")
  let leadId = $state(untrack(() => creator?.id ?? leads[0]?.id ?? ""))
  let status = $state<Project["status"]>("planning")
  let startAt = $state<string | null>(onDay().slice(0, 10))
  let dueAt = $state<string | null>(onDay(14).slice(0, 10))
  let errors = $state<Partial<Record<ProjectField, string>>>({})
  let submitError = $state(false)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!name.trim()) next.name = t("Enter a project name.")
    if (!leads.some(({ id }) => id === leadId)) next.leadId = t("Choose a project lead.")
    if (!startAt || !Number.isFinite(Date.parse(startAt))) next.startAt = t("Choose a start date.")
    if (!dueAt || !Number.isFinite(Date.parse(dueAt))) next.dueAt = t("Choose a due date.")
    else if (startAt && dueAt < startAt) next.dueAt = t("The due date must be on or after the start date.")
    errors = next
    submitError = false
    if (Object.keys(next).length || !startAt || !dueAt) return
    try {
      const project = store.actions.createProject({
        name: name.trim(), description: description.trim(), leadId, status,
        color: `var(--chart-${store.state.projects.length % 5 + 1})`,
        memberIds: creator && creator.id !== leadId ? [leadId, creator.id] : [leadId],
        startAt: iso(Date.parse(startAt)), dueAt: iso(Date.parse(dueAt)),
        createdAt: iso(Math.max(Date.now(), NOW)),
      })
      onClose()
      router.navigate(projectPath(project.id))
    } catch {
      submitError = true
    }
  }
</script>

{#snippet dateField(label: string, value: string | null, onChange: (value: string | null) => void)}
  <DatePicker locale={language()} {value} onValueChange={(next) => onChange(typeof next === "string" ? next : null)}>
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
{/snippet}

<Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:520px]">
    <form class="flex flex-col gap-4" onsubmit={submit} novalidate>
      <DialogHeader class="pr-0">
        <DialogTitle>{t("New project")}</DialogTitle>
        <DialogDescription>{t("Set a lead and schedule for the new project.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Project name")} name="name" error={errors.name}>
        <Input dir="auto" required maxlength={100} value={name} oninput={(event) => { name = event.currentTarget.value }} />
      </LabelledField>
      <LabelledField label={t("Description")} name="description">
        <Textarea dir="auto" maxlength={1000} rows={3} value={description} oninput={(event) => { description = event.currentTarget.value }} />
      </LabelledField>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <LabelledField label={t("Project lead")} error={errors.leadId}>
          <Choice label={t("Project lead")} value={leadId || null} onChange={(value) => { leadId = value }} options={leads.map(({ id, name }) => ({ value: id, label: name }))} />
        </LabelledField>
        <LabelledField label={ui("Status")}>
          <Choice
            label={ui("Status")} value={status} onChange={(value) => { status = value as Project["status"] }}
            options={Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))}
          />
        </LabelledField>
        <LabelledField label={t("Start date")} error={errors.startAt}>
          {@render dateField(t("Start date"), startAt, (value) => { startAt = value })}
        </LabelledField>
        <LabelledField label={ui("Due date")} error={errors.dueAt}>
          {@render dateField(ui("Due date"), dueAt, (value) => { dueAt = value })}
        </LabelledField>
      </div>
      {#if submitError}<p role="alert" class="text-[13px] text-destructive">{t("The project could not be created.")}</p>{/if}
      <DialogFooter>
        <DialogClose>{ui("Cancel")}</DialogClose>
        <Button type="submit" variant="primary">{t("Create project")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
