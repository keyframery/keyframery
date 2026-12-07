import { useT } from "./i18n"
import { toaster, useStore } from "./store.svelte"

export function useQualify() {
  const { actions } = useStore()
  const t = useT()
  return (id: string) => {
    try {
      actions.qualifyLead(id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be qualified."))
    }
  }
}
