"use client"

import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { MenuItem } from "@/components/ui/menu"
import { Textarea } from "@/components/ui/textarea"

import { fill } from "./crm-strings"
import type { Deal, DealStage } from "./data"
import { translate, useT } from "./i18n"
import { LabelledField } from "./kit"
import { can, toaster, useStore } from "./store"

export function DealStageBadge({ stage }: { stage?: DealStage }) {
  const t = useT()
  if (!stage) return <span className="text-muted-foreground">{t("Unassigned")}</span>
  return (
    <Badge variant="outline" className="whitespace-nowrap">
      <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: stage.color }} />
      {translate(t.language, stage.name)}
    </Badge>
  )
}

type Outcome = { deal: Deal; stage: DealStage }

export function useDealStageMove() {
  const { actions, state } = useStore()
  const t = useT()
  const [outcome, setOutcome] = React.useState<Outcome | null>(null)
  const editable = can(state, "crm:write")

  // Return true when Kanban can commit immediately. Closing a deal waits for the reason dialog.
  const move = (deal: Deal, stage: DealStage) => {
    if (!editable || stage.id === deal.stageId) return false
    if (stage.kind !== "open") {
      setOutcome({ deal, stage })
      return false
    }
    try {
      actions.moveDeal(deal.id, stage.id)
      return true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not move this deal."))
      return false
    }
  }

  return {
    move,
    dialog: editable && outcome && <DealOutcomeDialog outcome={outcome} close={() => setOutcome(null)} />,
  }
}

export function DealStageMenuItems({
  deal, stages, move,
}: {
  deal: Deal
  stages: DealStage[]
  move: (deal: Deal, stage: DealStage) => boolean
}) {
  const t = useT()
  return stages.filter((stage) => stage.id !== deal.stageId).map((stage) => (
    <MenuItem key={stage.id} value={stage.id} destructive={stage.kind === "lost"} onClick={() => move(deal, stage)}>
      {stage.kind === "won" ? t("Mark won") : stage.kind === "lost" ? t("Mark lost") : fill(t("Move to {stage}"), { stage: translate(t.language, stage.name) })}
    </MenuItem>
  ))
}

function DealOutcomeDialog({ outcome: { deal, stage }, close }: { outcome: Outcome; close: () => void }) {
  const { actions } = useStore()
  const t = useT()
  const [reason, setReason] = React.useState("")
  const [error, setError] = React.useState("")
  const lost = stage.kind === "lost"
  const label = t(lost ? "Mark lost" : "Mark won")
  const outcomeLabel = lost ? "lost" : "won"

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!reason.trim()) {
      setError(t("Enter a reason for closing this deal."))
      return
    }
    try {
      actions.moveDeal(deal.id, stage.id, { reason: reason.trim() })
      close()
    } catch (error) {
      setError(error instanceof Error ? error.message : t("Could not close this deal."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogBackdrop />
      <DialogContent>
        <form className="grid gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t(lost ? "Mark deal lost" : "Mark deal won")}</DialogTitle>
            <DialogDescription>{fill(t("Record why {deal} closed. The reason will be saved on the deal."), { deal: deal.name })}</DialogDescription>
          </DialogHeader>
          <LabelledField name="reason" label={t(lost ? "Reason lost" : "Reason won")} error={error}>
            <Textarea
              value={reason} rows={3}
              onChange={(event) => {
                setReason(event.target.value)
                setError("")
              }}
            />
          </LabelledField>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>{t("Cancel")}</DialogClose>
            <Button type="submit" variant={lost ? "destructive" : "primary"} data-agent-confirm={`Marks ${deal.name} ${outcomeLabel} with reason: ${reason.trim()}`}>
              {label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
