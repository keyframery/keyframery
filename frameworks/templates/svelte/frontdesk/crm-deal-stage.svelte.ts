import type { Deal, DealStage } from "./data"
import { useT } from "./i18n"
import { can, toaster, useStore } from "./store.svelte"

export type DealOutcome = { deal: Deal; stage: DealStage }
export type MoveDeal = (deal: Deal, stage: DealStage) => boolean

export function useDealStageMove() {
  const store = useStore()
  const t = useT()
  let outcome = $state.raw<DealOutcome | null>(null)

  const move: MoveDeal = (deal, stage) => {
    if (!can(store.state, "crm:write") || stage.id === deal.stageId) return false
    if (stage.kind !== "open") {
      outcome = { deal, stage }
      return false
    }
    try {
      store.actions.moveDeal(deal.id, stage.id)
      return true
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not move this deal."))
      return false
    }
  }

  return {
    move,
    get outcome() { return can(store.state, "crm:write") ? outcome : null },
    close() { outcome = null },
  }
}
