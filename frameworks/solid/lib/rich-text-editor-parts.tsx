import { omit } from "solid-js"

import { createParts, usePart, type PartProps } from "@ui-sdk/solid/primitive"
import type { StateOf } from "@ui-sdk/core"
import { richTextEditor, richTextEditorSummary } from "../../../src/components/core/rich-text-editor"

export {
  type RichTextEditorOptions, type DocumentV1, type RichTextValue, type EditorCommand,
  type ChangeReason, type EditorBookmark, type MentionItem, type SlashItem, type SearchContext,
  type RichTextEditorItem, type RichTextEditorLabels,
} from "../../../src/components/core/rich-text-editor"

const {
  Root: RichTextEditor, Label: RichTextEditorLabel, Description: RichTextEditorDescription,
  Toolbar: RichTextEditorToolbar, ToolbarGroup: RichTextEditorToolbarGroup, Separator: RichTextEditorSeparator,
  InsertTrigger: RichTextEditorInsertTrigger,
  Viewport: RichTextEditorViewport, Placeholder: RichTextEditorPlaceholder,
  FloatingToolbar: RichTextEditorFloatingToolbar,
  LinkPopover: RichTextEditorLinkPopover, SlashMenu: RichTextEditorSlashMenu,
  MentionList: RichTextEditorMentionList,
  ImageDialog: RichTextEditorImageDialog, UploadStatus: RichTextEditorUploadStatus,
  TableMenu: RichTextEditorTableMenu, Status: RichTextEditorStatus,
  Preview: RichTextEditorPreview, PreviewTrigger: RichTextEditorPreviewTrigger,
  ExpandTrigger: RichTextEditorExpandTrigger, Count: RichTextEditorCount, ClearDialog: RichTextEditorClearDialog,
  BlockHandle: RichTextEditorBlockHandle, BlockInsert: RichTextEditorBlockInsert, BlockMenu: RichTextEditorBlockMenu,
  TablePicker: RichTextEditorTablePicker, CellTools: RichTextEditorCellTools,
  FindBar: RichTextEditorFindBar, CodeToolbar: RichTextEditorCodeToolbar, ImageToolbar: RichTextEditorImageToolbar,
} = createParts(richTextEditor, {
  root: "div", label: "span", description: "p", toolbar: "div", "toolbar-group": "div",
  separator: "span", "insert-trigger": "button", viewport: "div", placeholder: "span",
  "floating-toolbar": "div", "link-popover": "div", "slash-menu": "div",
  "mention-list": "div", "image-dialog": "div",
  "upload-status": "div", "table-menu": "div", status: "div", preview: "div", "preview-trigger": "button",
  "expand-trigger": "button", count: "output", "clear-dialog": "div",
  "block-handle": "button", "block-insert": "button", "block-menu": "div", "table-picker": "div", "cell-tools": "button",
  "find-bar": "div", "code-toolbar": "div", "image-toolbar": "div",
})
const { Root: RichTextEditorSummary } = createParts(richTextEditorSummary, { root: "div" })

// UI SDK beta.23 needs explicit slot props for standalone keyed parts.
type KeyedPart<S extends "command" | "floating-command" | "slash-item" | "mention-option", Tag extends "button" | "div"> =
  Omit<PartProps<Tag, StateOf<typeof richTextEditor, S>>, "value"> & { value: string }
type CommandPart<S extends "command" | "floating-command"> = KeyedPart<S, "button">
type ChoicePart<S extends "slash-item" | "mention-option"> = KeyedPart<S, "div"> & { label?: string }

function RichTextEditorCommand(input: CommandPart<"command">) {
  const props = omit(input, "value")
  return usePart(richTextEditor, "command", () => ({ value: input.value }), props, "button")
}

function RichTextEditorFloatingCommand(input: CommandPart<"floating-command">) {
  const props = omit(input, "value")
  return usePart(richTextEditor, "floating-command", () => ({ value: input.value }), props, "button")
}

function RichTextEditorSlashItem(input: ChoicePart<"slash-item">) {
  const props = omit(input, "value", "label")
  return usePart(richTextEditor, "slash-item", () => ({ value: input.value, label: input.label }), props, "div")
}

function RichTextEditorMentionOption(input: ChoicePart<"mention-option">) {
  const props = omit(input, "value", "label")
  return usePart(richTextEditor, "mention-option", () => ({ value: input.value, label: input.label }), props, "div")
}

const commandMotion = "transition-[background-color,box-shadow,scale] duration-[calc(120ms*var(--kf-speed,1))] ease-house active:scale-[calc(1-0.015*var(--kf-flourish,1))] motion-reduce:transition-none"
const panelMotion = "origin-(--transform-origin) transition-[opacity,scale,filter] duration-[calc((220ms+140ms*var(--kf-flourish,1))*var(--kf-speed,1))] ease-spring starting:opacity-0 starting:scale-[calc(0.96-0.03*var(--kf-flourish,1))] starting:blur-[calc(4px*var(--kf-flourish,1))] data-ending-style:opacity-0 data-ending-style:scale-[0.96] data-ending-style:duration-[calc(140ms*var(--kf-speed,1))] data-ending-style:ease-house motion-reduce:transition-none!"

export {
  RichTextEditor, RichTextEditorLabel, RichTextEditorDescription, RichTextEditorToolbar,
  RichTextEditorToolbarGroup, RichTextEditorSeparator, RichTextEditorCommand, RichTextEditorInsertTrigger,
  RichTextEditorViewport, RichTextEditorPlaceholder, RichTextEditorFloatingToolbar, RichTextEditorFloatingCommand,
  RichTextEditorLinkPopover, RichTextEditorSlashMenu, RichTextEditorSlashItem, RichTextEditorMentionList,
  RichTextEditorMentionOption, RichTextEditorImageDialog, RichTextEditorUploadStatus, RichTextEditorTableMenu,
  RichTextEditorStatus, RichTextEditorPreview, RichTextEditorPreviewTrigger, RichTextEditorExpandTrigger,
  RichTextEditorCount, RichTextEditorClearDialog, RichTextEditorSummary, commandMotion, panelMotion,
  RichTextEditorBlockHandle, RichTextEditorBlockInsert, RichTextEditorBlockMenu, RichTextEditorTablePicker, RichTextEditorCellTools,
  RichTextEditorFindBar, RichTextEditorCodeToolbar, RichTextEditorImageToolbar,
}
