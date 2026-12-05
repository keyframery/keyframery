<script setup lang="ts">
import { computed, isVNode, type Component } from "vue"
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, Braces,
  CaseSensitive, CircleCheck, Code, Columns3, Combine, Copy, Ellipsis, Heading, Heading1,
  Heading2, Heading3, Highlighter, Image, IndentDecrease, IndentIncrease, Info, Italic,
  Link2, List, ListChecks, ListOrdered, Minus, PanelTop, Pilcrow, Plus, Quote, Redo2,
  Rows3, Search, Smile, Split, Strikethrough, Subscript, Superscript, Table2, Trash2,
  TriangleAlert, Type, Underline, Undo2, Unlink2, UserRound,
} from "@lucide/vue"
import type { Choice } from "@/components/keyframery/core/rich-text-editor-core"

const icons: Record<string, Component> = {
  bold: Bold, italic: Italic, underline: Underline, strike: Strikethrough, code: Code,
  link: Link2, unlink: Unlink2, subscript: Subscript, superscript: Superscript,
  highlight: Highlighter, color: Type, heading: Heading, paragraph: Pilcrow, "heading-1": Heading1,
  "heading-2": Heading2, "heading-3": Heading3, turnInto: Heading, "turn-into": Heading,
  bulletList: List, orderedList: ListOrdered, taskList: ListChecks, quote: Quote, codeBlock: Braces,
  details: PanelTop, callout: Info, warning: TriangleAlert, success: CircleCheck, rule: Minus, image: Image,
  insert: Plus, "emoji-picker": Smile, more: Ellipsis, "bubble-more": Ellipsis, "insert-table": Table2, "table-tools": Table2,
  undo: Undo2, redo: Redo2, indent: IndentIncrease, outdent: IndentDecrease, find: Search,
  "align-start": AlignLeft, "align-end": AlignRight, "align-center": AlignCenter,
  "align-justify": AlignJustify, "clear-format": CaseSensitive, clear: Trash2,
  addRowBefore: Rows3, addRowAfter: Rows3, deleteRow: Rows3,
  addColumnBefore: Columns3, addColumnAfter: Columns3, deleteColumn: Columns3,
  toggleHeader: PanelTop, mergeCells: Combine, splitCell: Split, deleteTable: Trash2,
  duplicate: Copy, copy: Copy, delete: Trash2, up: ArrowUp, down: ArrowDown,
  "move-up": ArrowUp, "move-down": ArrowDown, "block-duplicate": Copy, "block-copy": Copy,
  "block-delete": Trash2, "block-up": ArrowUp, "block-down": ArrowDown,
}
const props = defineProps<{ tool: Choice }>()
const iconNode = computed(() => isVNode(props.tool.icon) ? props.tool.icon : undefined)
const icon = computed(() => {
  const { icon, id } = props.tool
  if (typeof icon === "function" || (icon && typeof icon === "object")) return icon as Component
  return icons[id] ?? (id.startsWith("emoji:") ? Smile
    : id.startsWith("person:") ? UserRound
    : id.startsWith("highlight-") ? Highlighter
    : id.startsWith("color-") ? Type : Braces)
})
</script>

<template>
  <span v-if="tool.swatch" class="kf-editor-swatch"
    :style="{ backgroundColor: tool.swatch === 'inherit' ? 'var(--rte-ink)' : tool.swatch }" aria-hidden="true" />
  <span v-else-if="tool.emoji" class="kf-editor-glyph" aria-hidden="true">{{ tool.emoji }}</span>
  <span v-else-if="iconNode" class="kf-editor-glyph" aria-hidden="true"><component :is="iconNode" /></span>
  <span v-else-if="typeof tool.icon === 'string'" class="kf-editor-glyph" aria-hidden="true">{{ tool.icon }}</span>
  <component v-else :is="icon" :size="16" :stroke-width="1.5" aria-hidden="true" />
</template>
