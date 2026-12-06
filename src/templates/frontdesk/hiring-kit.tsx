"use client"

/* Hiring's shared parts: the stage and status marks, the candidate pipeline and the stage move,
   which asks before it rejects a candidate. */

import { Ellipsis, GripVertical } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Kanban, KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle, KanbanColumn, KanbanColumnBody,
  KanbanColumnHeader, KanbanColumnPicker, KanbanColumnTitle, KanbanEmpty, KanbanList,
  KanbanViewport, useKanban, useKanbanState, type KanbanValue,
} from "@/components/ui/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"

import { candidateStages, iso, NOW, type Candidate, type CandidateStage, type Job } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import type { Message } from "./i18n"
import { useT } from "./i18n"
import { PipelineColumnCount } from "./kanban-labels"
import { Choice, icon, InlineLink, PersonAvatar } from "./kit"
import { can, toaster, useStore } from "./store"
import { fill } from "./team-strings"

export const hiringPath = "/team/hiring"
export const jobPath = (id: string) => `${hiringPath}/${encodeURIComponent(id)}`
export const candidatePath = (id: string) => `${hiringPath}/candidates/${encodeURIComponent(id)}`

/** The time a change is recorded: now, never before the sample clock. */
export const stamp = () => iso(Math.max(Date.now(), NOW))

export const stageColor: Record<CandidateStage, string> = {
  applied: "var(--muted-foreground)",
  screening: "var(--chart-4)",
  interview: "var(--chart-2)",
  offer: "var(--chart-3)",
  hired: "var(--chart-1)",
  rejected: "var(--destructive)",
}
export const stageName = (stage: CandidateStage) => candidateStages.find((row) => row.id === stage)?.name as Message
export const jobStatusName: Record<Job["status"], Message> = { draft: "Draft", open: "Open", closed: "Closed" }
export const jobTypeName: Record<Job["type"], Message> = { "Full-time": "Full-time", "Part-time": "Part-time", Contract: "Contract" }
export const sourceName: Record<Candidate["source"], Message> = { referral: "Referral", careers: "Careers page", direct: "Direct application" }
export const departments = ["Engineering", "Marketing", "Operations", "People", "Product", "Sales", "Support"] as const satisfies readonly Message[]

export function StageBadge({ stage }: { stage: CandidateStage }) {
  const t = useT()
  return (
    <Badge variant="outline" className="whitespace-nowrap">
      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: stageColor[stage] }} />
      {t(stageName(stage))}
    </Badge>
  )
}

export function JobStatusBadge({ status }: { status: Job["status"] }) {
  const t = useT()
  return <Badge variant={status === "open" ? "success" : status === "draft" ? "secondary" : "outline"} className="whitespace-nowrap">{t(jobStatusName[status])}</Badge>
}

/* ------------------------------------------------------------------ moving a candidate */

/** Returns `move`, which is true when the stage changed at once. Rejecting waits for the confirm dialog. */
export function useCandidateMove() {
  const { state, actions } = useStore()
  const t = useT()
  const [pending, setPending] = React.useState<Candidate | null>(null)
  const editable = can(state, "hiring:write")

  const move = (candidate: Candidate, stage: CandidateStage) => {
    if (!editable || stage === candidate.stage) return false
    if (stage === "rejected") {
      setPending(candidate)
      return false
    }
    try {
      actions.moveCandidate(candidate.id, stage)
      return true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not move this candidate."))
      return false
    }
  }

  const dialog = editable && pending && (
    <AlertDialog open onOpenChange={(open) => { if (!open) setPending(null) }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{fill(t("Reject {name}?"), { name: pending.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t("The candidate leaves the active pipeline. Their application and notes stay on file, and you can move them back later.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <AlertDialogClose
            variant="destructive"
            data-agent-confirm={`Rejects ${pending.name}'s application`}
            onClick={() => {
              try {
                actions.moveCandidate(pending.id, "rejected")
              } catch (error) {
                toaster.error(error instanceof Error ? error.message : t("Could not move this candidate."))
              }
            }}
          >
            {t("Reject candidate")}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return { move, dialog, editable }
}

export function StageMenuItems({ candidate, move }: { candidate: Candidate; move: (candidate: Candidate, stage: CandidateStage) => boolean }) {
  const t = useT()
  return candidateStages.filter((stage) => stage.id !== candidate.stage).map((stage) => (
    <MenuItem key={stage.id} value={stage.id} destructive={stage.id === "rejected"} onClick={() => move(candidate, stage.id)}>
      {stage.id === "rejected" ? t("Reject") : fill(t("Move to {stage}"), { stage: t(stageName(stage.id)) })}
    </MenuItem>
  ))
}

/* ------------------------------------------------------------------ the pipeline */

type Move = ReturnType<typeof useCandidateMove>["move"]

/** Candidates in columns by stage. Drag a card or use its menu to move it. Within a stage, newest applications come first. */
export function CandidatePipeline({ candidates, jobs, editable, move, showJob = true, className }: {
  candidates: Candidate[]
  jobs: Job[]
  editable: boolean
  move: Move
  showJob?: boolean
  className?: string
}) {
  const t = useT()
  const { value, byId } = React.useMemo(() => {
    const columns = Object.fromEntries(candidateStages.map((stage) => [stage.id, { id: stage.id, title: t(stage.name as Message) }]))
    const cards: KanbanValue["cards"] = {}
    const cardOrder: KanbanValue["cardOrder"] = Object.fromEntries(candidateStages.map((stage) => [stage.id, []]))
    for (const candidate of [...candidates].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt))) {
      cards[candidate.id] = { id: candidate.id, title: candidate.name }
      cardOrder[candidate.stage].push(candidate.id)
    }
    return {
      value: { columns, cards, cardOrder, columnOrder: candidateStages.map((stage) => stage.id) },
      byId: new Map(candidates.map((candidate) => [candidate.id, candidate])),
    }
  }, [candidates, t])
  const jobTitle = new Map(jobs.map((job) => [job.id, job.title]))

  return (
    <Kanban
      label={t("Candidate pipeline")}
      instructions={t("Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.")}
      className={className ?? "[--kanban-column-width:max(11rem,calc((100%_-_5.5rem)/6))] [--kanban-list-height:30rem]"}
      value={value}
      readOnly={!editable}
      allowColumnDrag={false}
      canApply={(command) => command.type === "move-cards" &&
        command.move.from.length === 1 && command.move.from[0].columnId !== command.move.to.columnId
        ? true : t("Candidates are ordered by application date within each stage.")}
      onValueChange={(_, details) => {
        if (details.command.type !== "move-cards") return
        const { from, to } = details.command.move
        const candidate = byId.get(from[0].cardId)
        if (!candidate || !move(candidate, to.columnId as CandidateStage)) details.cancel()
      }}
    >
      <StagePicker />
      <KanbanViewport>
        {candidateStages.map((stage) => {
          const ids = value.cardOrder[stage.id]
          return (
            <KanbanColumn key={stage.id} value={stage.id}>
              <KanbanColumnHeader value={stage.id} className="pe-2 @max-[36.25rem]/kf-kanban:min-h-0 @max-[36.25rem]/kf-kanban:h-0 @max-[36.25rem]/kf-kanban:overflow-hidden @max-[36.25rem]/kf-kanban:py-0">
                <span data-kanban-status-icon aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: stageColor[stage.id] }} />
                <KanbanColumnTitle value={stage.id} render={<h3 />} />
                <PipelineColumnCount value={stage.id} total={ids.length} className="ms-auto" />
              </KanbanColumnHeader>
              <KanbanColumnBody value={stage.id}>
                <KanbanList value={stage.id} aria-label={fill(t("{stage} cards"), { stage: t(stageName(stage.id)) })}>
                  {ids.map((id) => (
                    <CandidateCard key={id} candidate={byId.get(id)!} job={showJob ? jobTitle.get(byId.get(id)!.jobId) : undefined} editable={editable} move={move} />
                  ))}
                </KanbanList>
                {!ids.length && <KanbanEmpty>{t("No candidates in this stage")}</KanbanEmpty>}
              </KanbanColumnBody>
            </KanbanColumn>
          )
        })}
      </KanbanViewport>
    </Kanban>
  )
}

function StagePicker() {
  const board = useKanban()
  const t = useT()
  const active = useKanbanState((state) => state.activeColumn)
  return (
    <KanbanColumnPicker>
      <Choice
        label={t("Pipeline stage")}
        value={active || candidateStages[0].id}
        options={candidateStages.map((stage) => ({ value: stage.id, label: t(stage.name as Message) }))}
        onChange={(stage) => board.showColumn(stage)}
      />
    </KanbanColumnPicker>
  )
}

function CandidateCard({ candidate, job, editable, move }: { candidate: Candidate; job?: string; editable: boolean; move: Move }) {
  const t = useT()
  const format = useDashboardFormat()
  return (
    <KanbanCard value={candidate.id} className="gap-2">
      <div className="flex min-w-0 items-start gap-2">
        <PersonAvatar person={candidate} />
        <KanbanCardTitle value={candidate.id} className="min-w-0 flex-1">
          <InlineLink to={candidatePath(candidate.id)} className="text-start whitespace-normal">{candidate.name}</InlineLink>
        </KanbanCardTitle>
        {editable && (
          <KanbanCardHandle value={candidate.id} aria-label={fill(t("Move {name}"), { name: candidate.name })} className="-mt-0.5 -me-1 shrink-0">
            <GripVertical {...icon} className="size-3.5" />
          </KanbanCardHandle>
        )}
      </div>
      {job && <KanbanCardMeta value={candidate.id} className="-mt-1 truncate">{job}</KanbanCardMeta>}
      <div className="flex items-center justify-between gap-1.5 text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{fill(t("Applied {date}"), { date: format.day(candidate.appliedAt) })}</span>
        {editable && (
          <Menu>
            <MenuTrigger aria-label={fill(t("Stage actions for {name}"), { name: candidate.name })} render={<Button variant="ghost" size="icon-sm" className="-me-1 shrink-0" />}>
              <Ellipsis {...icon} />
            </MenuTrigger>
            <MenuContent>
              <StageMenuItems candidate={candidate} move={move} />
            </MenuContent>
          </Menu>
        )}
      </div>
    </KanbanCard>
  )
}
