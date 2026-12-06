"use client"

import { Archive, Ellipsis, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@/components/ui/meter"
import { Textarea } from "@/components/ui/textarea"

import { candidateStages, type Candidate, type Job } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { ErrorPage } from "./errors"
import {
  CandidatePipeline, departments, hiringPath, JobStatusBadge, jobPath, jobStatusName, jobTypeName, sourceName,
  stageColor, stageName, stamp, useCandidateMove,
} from "./hiring-kit"
import { translate, useT } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter } from "./router"
import { can, me, toaster, useStore } from "./store"
import { Fact, Facts, Section } from "./team-kit"
import { counted, fill } from "./team-strings"

/* ------------------------------------------------------------------ a job */

export function JobPage({ id }: { id: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const { move, dialog, editable } = useCandidateMove()
  const [adding, setAdding] = React.useState(false)
  const [closing, setClosing] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const job = state.jobs.find((row) => row.id === id)
  if (!job) return <ErrorPage code="404" />

  const candidates = state.candidates.filter((candidate) => candidate.jobId === job.id)
  const manager = state.team.find((member) => member.id === job.hiringManagerId)
  const inPipeline = candidates.filter((candidate) => candidate.stage !== "rejected")
  const reopen = () => {
    try {
      actions.updateJob(job.id, { status: "open" })
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not save this job."))
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: hiringPath, label: t("Hiring") }}
        title={job.title}
        badges={<JobStatusBadge status={job.status} />}
        description={<>{translate(t.language, job.department)} · <bdi>{translate(t.language, job.location)}</bdi> · {t(jobTypeName[job.type])}</>}
        actions={editable && <>
          <Button render={<a {...linkProps(router, `${jobPath(job.id)}/edit`)} />}><Pencil {...icon} />{t("Edit")}</Button>
          {job.status === "open"
            ? <Button onClick={() => setClosing(true)}><Archive {...icon} />{t("Close job")}</Button>
            : <Button data-agent-confirm={`${job.status === "draft" ? "Publishes" : "Reopens"} the ${job.title} job to applications`} onClick={reopen}><RotateCcw {...icon} />{job.status === "draft" ? t("Publish job") : t("Reopen job")}</Button>}
          <Button variant="primary" onClick={() => setAdding(true)}><Plus {...icon} />{t("Add candidate")}</Button>
          <Menu>
            <MenuTrigger aria-label={t("More job actions")} render={<Button size="icon" variant="ghost" />}><Ellipsis {...icon} /></MenuTrigger>
            <MenuContent align="end">
              <MenuItem value="delete" destructive disabled={candidates.length > 0} onClick={() => setDeleting(true)}>
                <Trash2 {...icon} />{candidates.length ? t("Delete (close it to keep its candidates)") : t("Delete job")}
              </MenuItem>
            </MenuContent>
          </Menu>
        </>}
      />

      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("About the role")}>
            <p className="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{job.description}</p>
          </Section>
          <Section title={t("Pipeline")} description={counted(t, inPipeline.length, "{count} candidate in the running", "{count} candidates in the running")}>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-5">
              {candidateStages.filter((stage) => stage.id !== "rejected").map((stage) => {
                const n = candidates.filter((candidate) => candidate.stage === stage.id).length
                return (
                  <li key={stage.id}>
                    <Meter value={n} max={Math.max(1, candidates.length)} aria-label={t(stageName(stage.id))} locale={format.locale} getValueLabel={() => format.number(n)} className="flex flex-col gap-2">
                      <MeterLabel className="text-[12px] text-muted-foreground">{t(stageName(stage.id))}</MeterLabel>
                      <span className="text-[20px] leading-none font-semibold tabular-nums">{format.number(n)}</span>
                      <MeterTrack style={{ "--meter-fill": stageColor[stage.id] } as React.CSSProperties}><MeterIndicator /></MeterTrack>
                    </Meter>
                  </li>
                )
              })}
            </ul>
          </Section>
        </div>
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Status")}><JobStatusBadge status={job.status} /></Fact>
            <Fact label={t("Hiring manager")}>
              {manager ? <span className="flex min-w-0 items-center gap-2"><PersonAvatar person={manager} /><InlineLink to={`/profiles/user/${encodeURIComponent(manager.id)}`}>{manager.name}</InlineLink></span> : t("Unassigned")}
            </Fact>
            <Fact label={t("Department")}>{translate(t.language, job.department)}</Fact>
            <Fact label={t("Employment type")}>{t(jobTypeName[job.type])}</Fact>
            <Fact label={t("Location")}><bdi>{translate(t.language, job.location)}</bdi></Fact>
            <Fact label={t("Posted")}><bdi>{format.date(job.createdAt)}</bdi></Fact>
            <Fact label={t("Updated")}><bdi>{format.date(job.updatedAt)}</bdi></Fact>
          </Facts>
        </Section>
      </div>

      <section aria-labelledby="job-candidates" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="job-candidates" className="text-[15px] font-semibold tracking-tight">{t("Candidates")}</h2>
          <span className="text-[13px] text-muted-foreground">{counted(t, candidates.length, "{count} application", "{count} applications")}</span>
        </div>
        <CandidatePipeline candidates={candidates} jobs={state.jobs} editable={editable} move={move} showJob={false} />
      </section>

      {dialog}
      {adding && <AddCandidateDialog job={job} close={() => setAdding(false)} />}
      <AlertDialog open={closing} onOpenChange={setClosing}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{fill(t("Close {job}?"), { job: job.title })}</AlertDialogTitle>
            <AlertDialogDescription>{t("The job stops taking applications. Its candidates stay in the pipeline, and you can reopen it at any time.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <AlertDialogClose variant="destructive" data-agent-confirm={`Closes the ${job.title} job to new applications`} onClick={() => { try { actions.updateJob(job.id, { status: "closed" }) } catch (error) { toaster.error(error instanceof Error ? error.message : t("Could not save this job.")) } }}>
              {t("Close job")}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{fill(t("Delete {job}?"), { job: job.title })}</AlertDialogTitle>
            <AlertDialogDescription>{t("This removes the job from Larkspur. It can’t be undone.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <AlertDialogClose variant="destructive" data-agent-confirm={`Deletes the ${job.title} job`} onClick={() => {
              try {
                actions.deleteJob(job.id)
                router.navigate(hiringPath)
              } catch (error) {
                toaster.error(error instanceof Error ? error.message : t("Could not delete this job."))
              }
            }}>
              {t("Delete job")}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

function AddCandidateDialog({ job, close }: { job: Job; close: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const [draft, setDraft] = React.useState({ name: "", email: "", location: "", source: "careers" as Candidate["source"] })
  const [errors, setErrors] = React.useState<Partial<Record<"name" | "email" | "save", string>>>({})
  const set = (key: keyof typeof draft, value: string) => {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors({})
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const email = draft.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!draft.name.trim()) next.name = t("Enter the candidate’s name.")
    if (!isEmail(email)) next.email = t("Enter a valid email address.")
    else if (state.candidates.some((candidate) => candidate.jobId === job.id && candidate.email === email)) next.email = t("This person has already applied for this job.")
    if (Object.keys(next).length) return setErrors(next)
    try {
      const at = stamp()
      actions.createCandidate({
        jobId: job.id, name: draft.name.trim(), email, stage: "applied", source: draft.source,
        location: draft.location.trim() || job.location, appliedAt: at, updatedAt: at, notes: "", attachments: [],
      })
      close()
    } catch (error) {
      setErrors({ save: error instanceof Error ? error.message : t("Could not add this candidate.") })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:480px]">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t("Add candidate")}</DialogTitle>
            <DialogDescription>{fill(t("They start in Applied for {job}."), { job: job.title })}</DialogDescription>
          </DialogHeader>
          <LabelledField label={t("Full name")} name="name" error={errors.name}>
            <Input value={draft.name} onChange={(event) => set("name", event.target.value)} dir="auto" autoComplete="off" />
          </LabelledField>
          <LabelledField label={t("Email")} name="email" error={errors.email}>
            <Input value={draft.email} onChange={(event) => set("email", event.target.value)} dir="ltr" inputMode="email" autoComplete="off" />
          </LabelledField>
          <div className="grid gap-4 sm:grid-cols-2">
            <LabelledField label={t("Location")} name="location" hint={t("Leave empty to use the job’s location.")}>
              <Input value={draft.location} onChange={(event) => set("location", event.target.value)} dir="auto" placeholder={translate(t.language, job.location)} />
            </LabelledField>
            <LabelledField label={t("Source")}>
              <Choice label={t("Source")} value={draft.source} onChange={(value) => set("source", value)}
                options={(Object.keys(sourceName) as Candidate["source"][]).map((source) => ({ value: source, label: t(sourceName[source]) }))} />
            </LabelledField>
          </div>
          {errors.save && <p role="alert" className="text-[13px] text-destructive">{errors.save}</p>}
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" data-agent-confirm={`Adds ${draft.name.trim() || "a candidate"} to the ${job.title} pipeline`}>{t("Add candidate")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ create and edit */

type JobDraft = Pick<Job, "title" | "department" | "location" | "type" | "status" | "description" | "hiringManagerId">
type JobErrors = Partial<Record<keyof JobDraft | "save", string>>

export function JobFormPage({ id }: { id?: string }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const job = id ? state.jobs.find((row) => row.id === id) : undefined
  const [draft, setDraft] = React.useState<JobDraft>(() => job
    ? { title: job.title, department: job.department, location: job.location, type: job.type, status: job.status, description: job.description, hiringManagerId: job.hiringManagerId }
    : { title: "", department: "Engineering", location: "Remote · US", type: "Full-time", status: "draft", description: "", hiringManagerId: me(state)?.id ?? "" })
  const [errors, setErrors] = React.useState<JobErrors>({})
  if (id && !job) return <ErrorPage code="404" />

  const managers = state.team.filter((member) => member.status === "active")
  const back = job ? jobPath(job.id) : hiringPath
  const set = <K extends keyof JobDraft>(key: K, value: JobDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined, save: undefined }))
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const next: JobErrors = {}
    if (!draft.title.trim()) next.title = t("Enter a job title.")
    if (!draft.location.trim()) next.location = t("Enter where the role is based.")
    if (draft.description.trim().length < 40) next.description = t("Describe the role in at least 40 characters.")
    if (!managers.some((member) => member.id === draft.hiringManagerId)) next.hiringManagerId = t("Choose a hiring manager.")
    if (Object.keys(next).length) {
      setErrors(next)
      const form = event.currentTarget as HTMLFormElement
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      return
    }
    const values = { ...draft, title: draft.title.trim(), location: draft.location.trim(), description: draft.description.trim() }
    try {
      const at = stamp()
      if (job) {
        actions.updateJob(job.id, { ...values, updatedAt: at })
        router.navigate(jobPath(job.id))
      } else {
        const created = actions.createJob({ ...values, createdAt: at, updatedAt: at })
        router.navigate(jobPath(created.id))
      }
    } catch (error) {
      setErrors({ save: error instanceof Error ? error.message : t("Could not save this job.") })
    }
  }

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: back, label: job ? job.title : t("Hiring") }}
        title={job ? t("Edit job") : t("Create job")}
        description={job ? job.title : t("Describe the role, then publish it when it’s ready for applicants.")}
      />
      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <Card className="min-w-0">
          <form noValidate onSubmit={submit} className="flex flex-col gap-5">
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Job details")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Job title")} name="title" error={errors.title} className="sm:col-span-2">
                <Input name="title" value={draft.title} onChange={(event) => set("title", event.target.value)} dir="auto" placeholder={t("e.g. Implementation Specialist")} />
              </LabelledField>
              <LabelledField label={t("Department")}>
                <Choice label={t("Department")} value={draft.department} onChange={(value) => set("department", value)} options={departments.map((name) => ({ value: name, label: t(name) }))} />
              </LabelledField>
              <LabelledField label={t("Location")} name="location" error={errors.location}>
                <Input name="location" value={draft.location} onChange={(event) => set("location", event.target.value)} dir="auto" />
              </LabelledField>
              <LabelledField label={t("Employment type")}>
                <Choice label={t("Employment type")} value={draft.type} onChange={(value) => set("type", value as Job["type"])}
                  options={(Object.keys(jobTypeName) as Job["type"][]).map((type) => ({ value: type, label: t(jobTypeName[type]) }))} />
              </LabelledField>
              <LabelledField label={t("Status")} hint={draft.status === "draft" ? t("Drafts are visible to your team only.") : undefined}>
                <Choice label={t("Status")} value={draft.status} onChange={(value) => set("status", value as Job["status"])}
                  options={(Object.keys(jobStatusName) as Job["status"][]).map((status) => ({ value: status, label: t(jobStatusName[status]) }))} />
              </LabelledField>
              <LabelledField label={t("Hiring manager")} error={errors.hiringManagerId} className="sm:col-span-2">
                <Choice label={t("Hiring manager")} value={draft.hiringManagerId || null} onChange={(value) => set("hiringManagerId", value)} placeholder={t("Choose a hiring manager")}
                  options={managers.map((member) => ({ value: member.id, label: `${member.name} · ${translate(t.language, member.title)}` }))} />
              </LabelledField>
              <LabelledField label={t("Description")} name="description" error={errors.description} hint={t("What the person will do and who they’ll work with.")} className="sm:col-span-2">
                <Textarea name="description" rows={7} value={draft.description} onChange={(event) => set("description", event.target.value)} dir="auto" />
              </LabelledField>
              {errors.save && <p role="alert" className="text-[13px] text-destructive sm:col-span-2">{errors.save}</p>}
            </CardContent>
            <CardFooter className="justify-end gap-2 border-t border-border pt-4">
              <Button variant="ghost" render={<a {...linkProps(router, back)} />}>{t("Cancel")}</Button>
              <Button type="submit" variant="primary" data-agent-confirm={job ? `Saves changes to the ${job.title} job` : `Creates the ${draft.title.trim() || "new"} job`}>
                {job ? t("Save job") : t("Create job")}
              </Button>
            </CardFooter>
          </form>
        </Card>
        <Card render={<aside />} className="min-w-0">
          <CardHeader>
            <CardTitle render={<h2 />}>{t("Listing preview")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <JobStatusBadge status={draft.status} />
              <Badge variant="outline">{t(jobTypeName[draft.type])}</Badge>
            </div>
            <p className="text-[15px] font-semibold tracking-tight" dir="auto">{draft.title.trim() || t("Job title")}</p>
            <p className="text-[13px] text-muted-foreground">{translate(t.language, draft.department)} · <bdi>{translate(t.language, draft.location.trim()) || "—"}</bdi></p>
            <p className="line-clamp-5 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{draft.description.trim() || t("The description appears here as applicants will read it.")}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
