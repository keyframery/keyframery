import { ref } from "vue"

import type { Company, Deal, DealStage, Member } from "./data"
import { useT } from "./i18n"
import { can, toaster, useStore } from "./store"

export const dealsPath = "/crm/deals"
export const detailPath = (id: string) => dealsPath + "/" + encodeURIComponent(id)
export type DealRow = Deal & { company?: Company; owner?: Member }
export type MoveDeal = (deal: Deal, stage: DealStage) => boolean
export type Outcome = { deal: Deal; stage: DealStage }

export function useDealStageMove() {
  const { actions, state } = useStore()
  const t = useT()
  const outcome = ref<Outcome | null>(null)
  const move: MoveDeal = (deal, stage) => {
    if (!can(state, "crm:write") || stage.id === deal.stageId) return false
    if (stage.kind !== "open") {
      outcome.value = { deal, stage }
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
  return { move, outcome }
}
