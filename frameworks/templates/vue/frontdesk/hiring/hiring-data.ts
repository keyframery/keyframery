import { computed, ref } from "vue"

import { candidateStages, iso, NOW, type Candidate, type CandidateStage, type Job } from "../data"
import { useT, type Message } from "../i18n"
import { can, toaster, useStore } from "../store"

export const hiringPath = "/team/hiring"
export const jobPath = (id: string) => `${hiringPath}/${encodeURIComponent(id)}`
export const candidatePath = (id: string) => `${hiringPath}/candidates/${encodeURIComponent(id)}`

/** The time a change is recorded: now, never before the sample clock. */
export const stamp = () => iso(Math.max(Date.now(), NOW))
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
export const activeCandidate = (candidate: Candidate) => candidate.stage !== "hired" && candidate.stage !== "rejected"

export const stageColor: Record<CandidateStage, string> = {
  applied: "var(--muted-foreground)", screening: "var(--chart-4)", interview: "var(--chart-2)",
  offer: "var(--chart-3)", hired: "var(--chart-1)", rejected: "var(--destructive)",
}
export const stageName = (stage: CandidateStage) => candidateStages.find((row) => row.id === stage)?.name as Message
export const jobStatusName: Record<Job["status"], Message> = { draft: "Draft", open: "Open", closed: "Closed" }
export const jobTypeName: Record<Job["type"], Message> = { "Full-time": "Full-time", "Part-time": "Part-time", Contract: "Contract" }
export const sourceName: Record<Candidate["source"], Message> = { referral: "Referral", careers: "Careers page", direct: "Direct application" }
export const departments = ["Engineering", "Marketing", "Operations", "People", "Product", "Sales", "Support"] as const satisfies readonly Message[]

export function useCandidateMove() {
  const { state, actions } = useStore()
  const t = useT()
  const pending = ref<Candidate | null>(null)
  const editable = computed(() => can(state, "hiring:write"))
  function move(candidate: Candidate, stage: CandidateStage) {
    if (!editable.value || candidate.stage === stage) return false
    if (stage === "rejected") { pending.value = candidate; return false }
    return write(candidate.id, stage)
  }
  function write(id: string, stage: CandidateStage) {
    try {
      actions.moveCandidate(id, stage)
      return true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not move this candidate."))
      return false
    }
  }
  function reject(id: string) {
    if (editable.value) write(id, "rejected")
  }
  return { pending, editable, move, reject }
}

export type MoveCandidate = ReturnType<typeof useCandidateMove>["move"]
