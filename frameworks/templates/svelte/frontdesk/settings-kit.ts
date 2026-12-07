export { default as FormCard } from "./settings-form-card.svelte"
export { default as RemovalDialog } from "./settings-removal-dialog.svelte"

export type Removal = { title: string; description: string; label: string; confirm: string; run: () => void }

export async function copyText(value: string, onSuccess: () => void, onFailure: () => void) {
  try {
    await navigator.clipboard.writeText(value)
    onSuccess()
  } catch {
    onFailure()
  }
}
