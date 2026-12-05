import { createParts } from "@ui-sdk/vue/primitive"

import { richTextEditor, richTextEditorSummary } from "@/components/keyframery/core/rich-text-editor-core"
import { cn } from "@/lib/utils"

const { Root: Summary } = createParts(richTextEditorSummary, { root: "div" })

export const parts = {
  ...createParts(richTextEditor, {
    root: "div",
    "label": "span",
    "description": "p",
    "toolbar": "div",
    "toolbar-group": "div",
    "separator": "span",
    "insert-trigger": "button",
    "viewport": "div",
    "placeholder": "span",
    "floating-toolbar": "div",
    "link-popover": "div",
    "slash-menu": "div",
    "mention-list": "div",
    "image-dialog": "div",
    "upload-status": "div",
    "table-menu": "div",
    "status": "div",
    "preview": "div",
    "preview-trigger": "button",
    "expand-trigger": "button",
    "count": "output",
    "clear-dialog": "div",
    "block-handle": "button",
    "block-insert": "button",
    "block-menu": "div",
    "table-picker": "div",
    "cell-tools": "button",
    "find-bar": "div",
    "code-toolbar": "div",
    "image-toolbar": "div",
  }),
  Summary,
}

export const commandMotion = "transition-[background-color,box-shadow,scale] duration-[calc(120ms*var(--kf-speed,1))] ease-house active:scale-[calc(1-0.015*var(--kf-flourish,1))] motion-reduce:transition-none"
export const panelMotion = "origin-(--transform-origin) transition-[opacity,scale,filter] duration-[calc((220ms+140ms*var(--kf-flourish,1))*var(--kf-speed,1))] ease-spring starting:opacity-0 starting:scale-[calc(0.96-0.03*var(--kf-flourish,1))] starting:blur-[calc(4px*var(--kf-flourish,1))] data-ending-style:opacity-0 data-ending-style:scale-[0.96] data-ending-style:duration-[calc(140ms*var(--kf-speed,1))] data-ending-style:ease-house motion-reduce:transition-none!"

export const editorKey = cn("kf-editor-key", commandMotion)
export const editorPanel = cn("kf-editor-panel", panelMotion)

export const editorIconKey = cn(editorKey, "kf-editor-icon-key")

export type LabelFor = (key: string, fallback?: string) => string
export const defaultLabel: LabelFor = (key, fallback) => fallback ?? key

export function highlightPreview(element: unknown) {
  if (!(element instanceof HTMLElement) || !element.querySelector("pre[data-rte-language] > code")) return
  void import("@/components/keyframery/core/rich-text-editor-highlight-core").then(({ highlightCodePreview }) => {
    if (element.isConnected) highlightCodePreview(element)
  }).catch(() => { /* Keep plain code visible if the optional highlighter is unavailable. */ })
}
