<script lang="ts">
  import type { Choice } from "$lib/components/keyframery/core/rich-text-editor-core"
  import {
    AlignCenter, AlignLeft, AlignJustify, AlignRight, ArrowDown,
    ArrowUp, Bold, Braces, CaseSensitive, CircleCheck,
    Code, Columns3, Combine, Copy, Ellipsis, Heading, Heading1,
    Heading2, Heading3, Highlighter, Image, IndentDecrease, IndentIncrease, Info, Italic, Link2, List,
    ListChecks, ListOrdered, Minus, PanelTop, Pilcrow, Plus, Quote, Redo2, Rows3, Search,
    Smile, Split, Strikethrough, Subscript, Superscript, Table2, Trash2, TriangleAlert, Type,
    Underline, Undo2, Unlink2, UserRound,
  } from "@lucide/svelte"

  let { tool }: { tool: Choice } = $props()

  const glyphs: Record<string, typeof Bold> = {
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
  const Icon = $derived(typeof tool.icon === "function" ? tool.icon as typeof Bold
    : glyphs[tool.id] ?? (tool.id.startsWith("emoji:") ? Smile
      : tool.id.startsWith("person:") ? UserRound
      : tool.id.startsWith("highlight-") ? Highlighter
      : tool.id.startsWith("color-") ? Type : Braces))
</script>

{#if tool.swatch}
  <span class="kf-editor-swatch" style:background-color={tool.swatch === "inherit" ? "var(--rte-ink)" : tool.swatch} aria-hidden="true"></span>
{:else if tool.emoji || typeof tool.icon === "string"}
  <span class="kf-editor-glyph" aria-hidden="true">{tool.emoji || tool.icon}</span>
{:else}
  <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
{/if}
