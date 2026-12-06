import { candidateStages, iso, NOW, type Candidate, type CandidateStage, type Job } from "./data"
import type { Message } from "./i18n"

export const hiringPath = "/team/hiring"
export const jobPath = (id: string) => `${hiringPath}/${encodeURIComponent(id)}`
export const candidatePath = (id: string) => `${hiringPath}/candidates/${encodeURIComponent(id)}`

/** The time a change is recorded, never before the sample clock. */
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

export type MoveCandidate = (candidate: Candidate, stage: CandidateStage) => boolean
