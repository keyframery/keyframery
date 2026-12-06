import type { Candidate, CandidateStage } from "./data"
import { useT } from "./i18n"
import { can, toaster, useStore } from "./store.svelte"

export function useCandidateMove() {
  const store = useStore()
  const t = useT()
  let pending = $state.raw<Candidate>()
  let editable = $derived(can(store.state, "hiring:write"))

  function apply(candidate: Candidate, stage: CandidateStage) {
    try {
      store.actions.moveCandidate(candidate.id, stage)
      return true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not move this candidate."))
      return false
    }
  }

  return {
    get editable() { return editable },
    get pending() { return pending },
    move(candidate: Candidate, stage: CandidateStage) {
      if (!editable || stage === candidate.stage) return false
      if (stage === "rejected") {
        pending = candidate
        return false
      }
      return apply(candidate, stage)
    },
    reject(candidate: Candidate) { return apply(candidate, "rejected") },
    clear() { pending = undefined },
  }
}
