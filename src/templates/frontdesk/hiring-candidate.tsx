"use client"

import { ArrowRight, Check, Ellipsis, Mail } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Menu, MenuContent, MenuTrigger } from "@/components/ui/menu"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { CandidateStage } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import { ErrorPage } from "./errors"
import { candidatePath, hiringPath, jobPath, sourceName, StageBadge, StageMenuItems, stageName, useCandidateMove } from "./hiring-kit"
import { useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { toaster, useStore } from "./store"
import { Fact, Facts, Quiet, Section } from "./team-kit"
import { fill } from "./team-strings"

const path: CandidateStage[] = ["applied", "screening", "interview", "offer", "hired"]

export function CandidatePage({ id }: { id: string }) {
  const { state, actions } = useStore()
  const t = useT()
  const format = useDashboardFormat()
  const { move, dialog, editable } = useCandidateMove()
  const candidate = state.candidates.find((row) => row.id === id)
  const [notes, setNotes] = React.useState(candidate?.notes ?? "")
  if (!candidate) return <ErrorPage code="404" />

  const job = state.jobs.find((row) => row.id === candidate.jobId)
  const step = path.indexOf(candidate.stage)
  const next = step >= 0 && step < path.length - 1 ? path[step + 1] : undefined
  const others = state.candidates.filter((row) => row.jobId === candidate.jobId && row.id !== candidate.id && row.stage !== "rejected").slice(0, 5)
  const notesChanged = notes.trim() !== candidate.notes.trim()

  return (
    <div className={pageStack}>
      <PageHeader
        back={{ to: job ? jobPath(job.id) : `${hiringPath}?view=pipeline`, label: job?.title ?? t("Hiring") }}
        lead={<PersonAvatar person={candidate} size="lg" />}
        title={candidate.name}
        badges={<StageBadge stage={candidate.stage} />}
        description={job ? <>{fill(t("Applied for {job}"), { job: job.title })} · <bdi>{candidate.location}</bdi></> : <bdi>{candidate.location}</bdi>}
        actions={<>
          <Button render={<a href={`mailto:${candidate.email}`} />}><Mail {...icon} />{t("Email")}</Button>
          {editable && next && (
            <Button variant="primary" onClick={() => move(candidate, next)} data-agent-confirm={next === "hired" ? `Marks ${candidate.name} as hired` : undefined}>
              {fill(t("Move to {stage}"), { stage: t(stageName(next)) })}<ArrowRight {...icon} className="rtl:-scale-x-100" />
            </Button>
          )}
          {editable && (
            <Menu>
              <MenuTrigger aria-label={fill(t("Stage actions for {name}"), { name: candidate.name })} render={<Button size="icon" variant="ghost" />}><Ellipsis {...icon} /></MenuTrigger>
              <MenuContent align="end"><StageMenuItems candidate={candidate} move={move} /></MenuContent>
            </Menu>
          )}
        </>}
      />

      <Section title={t("Progress")} description={candidate.stage === "rejected" ? t("This application was rejected. Move it to a stage to reopen it.") : undefined}>
        <ol className={cn("grid grid-cols-5 gap-2", candidate.stage === "rejected" && "opacity-60")}>
          {path.map((stage, i) => {
            const done = step > i
            const current = step === i
            return (
              <li key={stage} aria-current={current ? "step" : undefined} className="flex min-w-0 flex-col gap-2">
                <span aria-hidden className={cn("h-1 rounded-full bg-border", (done || current) && "bg-[var(--chart-1)]")} />
                <span className={cn("flex min-w-0 items-center gap-1.5 text-[12px] sm:text-[13px]", current ? "font-semibold" : "text-muted-foreground")}>
                  {done && <Check {...icon} className="size-3.5 shrink-0 max-sm:hidden" />}
                  <span className="truncate">{t(stageName(stage))}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </Section>

      <div className="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("Notes")} description={t("Shared with everyone who can see hiring.")}>
            <form
              className="flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault()
                try {
                  actions.updateCandidate(candidate.id, { notes: notes.trim() })
                } catch (error) {
                  toaster.error(error instanceof Error ? error.message : t("Could not save these notes."))
                }
              }}
            >
              <Textarea aria-label={t("Notes")} rows={5} value={notes} readOnly={!editable} onChange={(event) => setNotes(event.target.value)} dir="auto" />
              {editable && (
                <div className="flex justify-end gap-2">
                  {notesChanged && <Button variant="ghost" type="button" onClick={() => setNotes(candidate.notes)}>{t("Discard")}</Button>}
                  <Button type="submit" disabled={!notesChanged}>{t("Save notes")}</Button>
                </div>
              )}
            </form>
          </Section>
          <Section title={t("Activity")}>
            <ol className="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1.5 before:start-[5px] before:w-px before:bg-border">
              {candidate.updatedAt !== candidate.appliedAt && (
                <li className="relative text-[13px]">
                  <span aria-hidden className="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-[var(--chart-2)]" />
                  <p className="font-medium">{fill(t("In {stage}"), { stage: t(stageName(candidate.stage)) })}</p>
                  <p className="text-muted-foreground"><bdi>{format.date(candidate.updatedAt)}</bdi></p>
                </li>
              )}
              <li className="relative text-[13px]">
                <span aria-hidden className="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-muted-foreground" />
                <p className="font-medium">{fill(t("Applied through {source}"), { source: t(sourceName[candidate.source]).toLowerCase() })}</p>
                <p className="text-muted-foreground"><bdi>{format.date(candidate.appliedAt)}</bdi></p>
              </li>
            </ol>
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <Section title={t("Details")}>
            <Facts>
              <Fact label={t("Email")}><a className="underline-offset-4 hover:underline" href={`mailto:${candidate.email}`}><bdi>{candidate.email}</bdi></a></Fact>
              <Fact label={t("Location")}><bdi>{candidate.location}</bdi></Fact>
              <Fact label={t("Source")}>{t(sourceName[candidate.source])}</Fact>
              <Fact label={t("Job")}>{job ? <InlineLink to={jobPath(job.id)} className="text-start whitespace-normal">{job.title}</InlineLink> : "—"}</Fact>
              <Fact label={t("Applied")}><bdi>{format.date(candidate.appliedAt)}</bdi></Fact>
            </Facts>
          </Section>
          <Section title={t("Also applying")}>
            {others.length ? (
              <ul className="flex flex-col gap-2.5">
                {others.map((row) => (
                  <li key={row.id} className="flex min-w-0 items-center gap-2.5">
                    <PersonAvatar person={row} />
                    <InlineLink to={candidatePath(row.id)} className="min-w-0 flex-1 truncate text-start">{row.name}</InlineLink>
                    <StageBadge stage={row.stage} />
                  </li>
                ))}
              </ul>
            ) : <Quiet>{t("No one else is in the running for this job.")}</Quiet>}
          </Section>
        </div>
      </div>
      {dialog}
    </div>
  )
}

