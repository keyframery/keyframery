"use client"

import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"
import type { StateOf } from "@ui-sdk/core"
import { richTextEditor, richTextEditorSummary } from "@/components/core/rich-text-editor"

export {
  type RichTextEditorOptions, type DocumentV1, type RichTextValue, type EditorCommand,
  type ChangeReason, type EditorBookmark, type MentionItem, type SlashItem, type SearchContext,
} from "@/components/core/rich-text-editor"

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
} = createParts(richTextEditor, {
  root: "div", label: "span", description: "p", toolbar: "div", "toolbar-group": "div",
  separator: "span", "insert-trigger": "button", viewport: "div", placeholder: "span",
  "floating-toolbar": "div", "link-popover": "div", "slash-menu": "div",
  "mention-list": "div", "image-dialog": "div",
  "upload-status": "div", "table-menu": "div", status: "div", preview: "div", "preview-trigger": "button",
  "expand-trigger": "button", count: "output", "clear-dialog": "div",
})
const { Root: RichTextEditorSummary } = createParts(richTextEditorSummary, { root: "div" })

// UI SDK beta.23 needs explicit slot props for standalone keyed parts.
type KeyedPart<S extends "command" | "floating-command" | "slash-item" | "mention-option", Tag extends "button" | "div"> =
  Omit<PartProps<Tag, StateOf<typeof richTextEditor, S>>, "value"> & { value: string }
type CommandPart<S extends "command" | "floating-command"> = KeyedPart<S, "button">
type ChoicePart<S extends "slash-item" | "mention-option"> = KeyedPart<S, "div"> & { label?: string }

function RichTextEditorCommand({ value, ...props }: CommandPart<"command">) {
  return usePart(richTextEditor, "command", { value }, props, "button")
}

function RichTextEditorFloatingCommand({ value, ...props }: CommandPart<"floating-command">) {
  return usePart(richTextEditor, "floating-command", { value }, props, "button")
}

function RichTextEditorSlashItem({ value, label, ...props }: ChoicePart<"slash-item">) {
  return usePart(richTextEditor, "slash-item", { value, label }, props, "div")
}

function RichTextEditorMentionOption({ value, label, ...props }: ChoicePart<"mention-option">) {
  return usePart(richTextEditor, "mention-option", { value, label }, props, "div")
}

const commandMotion = "transition-[background-color,box-shadow,scale] duration-[calc(120ms*var(--kf-speed,1))] ease-house active:scale-[calc(1-0.015*var(--kf-flourish,1))] motion-reduce:transition-none"
const panelMotion = "origin-(--transform-origin) transition-[opacity,scale,filter] duration-[calc(360ms*var(--kf-speed,1))] ease-spring starting:opacity-0 starting:scale-[calc(0.96-0.03*var(--kf-flourish,1))] starting:blur-[calc(4px*var(--kf-flourish,1))] motion-reduce:transition-none"

export {
  RichTextEditor, RichTextEditorLabel, RichTextEditorDescription, RichTextEditorToolbar,
  RichTextEditorToolbarGroup, RichTextEditorSeparator, RichTextEditorCommand, RichTextEditorInsertTrigger,
  RichTextEditorViewport, RichTextEditorPlaceholder, RichTextEditorFloatingToolbar, RichTextEditorFloatingCommand,
  RichTextEditorLinkPopover, RichTextEditorSlashMenu, RichTextEditorSlashItem, RichTextEditorMentionList,
  RichTextEditorMentionOption, RichTextEditorImageDialog, RichTextEditorUploadStatus, RichTextEditorTableMenu,
  RichTextEditorStatus, RichTextEditorPreview, RichTextEditorPreviewTrigger, RichTextEditorExpandTrigger,
  RichTextEditorCount, RichTextEditorClearDialog, RichTextEditorSummary, commandMotion, panelMotion,
}
