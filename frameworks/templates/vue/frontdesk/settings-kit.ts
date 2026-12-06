/* What the settings sections share: a form card that saves one draft through one store action, a
   removal dialog that gives the agent bridge the same confirmation text, and copying to the clipboard. */
export { default as FormCard } from "./settings/FormCard.vue"
export { default as RemovalDialog } from "./settings/RemovalDialog.vue"

export type Removal = { title: string; description: string; label: string; confirm: string; run: () => void }

export async function copyText(value: string, onSuccess: () => void, onFailure: () => void) {
  try {
    await navigator.clipboard.writeText(value)
    onSuccess()
  } catch {
    onFailure()
  }
}
