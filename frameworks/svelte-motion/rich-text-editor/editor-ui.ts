import type { Choice } from "$lib/components/keyframery/core/rich-text-editor-core"
import { cn } from "$lib/utils"
import { commandMotion, panelMotion } from "./parts"

export type LabelFor = (key: string, fallback?: string) => string
export type EditorPanels = {
  activePanel: string | null
  dismissPanel: (restoreFocus?: boolean) => void
  modalFinalFocus: () => HTMLElement | undefined
  labelFor: LabelFor
  hasUpload: boolean
}
export type RailState = { tools: readonly Choice[]; blockLabel: string; textColor?: string; alignment: string }

export const defaultLabel: LabelFor = (key, fallback) => fallback ?? key
export const key = cn("kf-editor-key", commandMotion)
export const panel = cn("kf-editor-panel", panelMotion)
export const iconKey = cn(key, "kf-editor-icon-key")

export function highlightPreview(element: HTMLDivElement) {
  if (!element.querySelector("pre[data-rte-language] > code")) return
  void import("$lib/components/keyframery/core/rich-text-editor-highlight-core").then(({ highlightCodePreview }) => {
    if (element.isConnected) highlightCodePreview(element)
  }).catch(() => { /* Keep plain code visible if the optional highlighter is unavailable. */ })
}
