/* The editor's UI SDK definition. Tiptap owns the editable DOM and its history;
   this definition owns the surrounding commands, focus, status and agent surface. */
import type { Editor } from "@tiptap/core"
import {
  animateOut, announce, bindLayer, createChange, createListbox, createRovingFocus, createTypeahead, definePrimitive,
  isComposing, isTypeaheadKey, position, prepareAnnouncements, type ChangeDetails,
} from "@ui-sdk/core"

import {
  mountEditor, type ChangeReason, type EditorBookmark, type EditorCommand, type EditorController,
  type EditorOptions, type ExecutionOptions, type EditorQuery, type EditorTarget, type EditorViewState,
} from "$lib/components/keyframery/core/rich-text-editor-engine-core"
import { readJSON, stylePresets, writePreviewHTML, type DocumentV1, type Mark, type RichTextValue } from "$lib/components/keyframery/core/rich-text-editor-model-core"

type Format = "json" | "html" | "markdown"
type Value = DocumentV1 | string
type Panel = "more" | "insert" | "table" | "table-picker" | "link" | "image" | "clear" | "mention" | "slash" | "emoji" | "block" | "turn-into" | "find" | "color" | "highlight" | "heading" | "align" | "emoji-picker"
type RichTextEditorLabels = Readonly<Record<string, string>>
type RichTextEditorItem = {
  id: string
  label: string
  icon?: unknown
  shortcut?: string
  keywords?: string[]
  isActive?: (editor: Editor) => boolean
  isDisabled?: (editor: Editor) => boolean
  run: (editor: Editor) => void
}
type ToolList = readonly (string | RichTextEditorItem)[]
type MentionItem = { id: string; label: string; description?: string; role?: string; email?: string; avatarUrl?: string }
type SlashItem = { id: string; label: string; keywords?: string[]; command: EditorCommand }
type SearchContext = { signal: AbortSignal }
type SaveState = "idle" | "saving" | "saved" | "error"

type RichTextEditorOptions = Omit<Partial<EditorOptions>, "onChange" | "onState" | "onKeyDown" | "value" | "format"> & {
  format?: Format
  value?: Value
  defaultValue?: Value
  onValueChange?: (value: Value, details: ChangeDetails<ChangeReason>) => void
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (value: boolean, details: ChangeDetails<"press" | "escape-key">) => void
  layout?: "composer" | "document"
  toolbar?: boolean | "inline" | "sticky" | "hidden" | ToolList
  toolbarSticky?: boolean
  bubbleMenu?: boolean | ToolList
  labels?: RichTextEditorLabels
  counts?: "both" | "none" | "words" | "characters"
  floatingToolbar?: boolean
  enableSlashMenu?: boolean
  searchMentions?: (query: string, context: SearchContext) => Promise<readonly MentionItem[]>
  slashCommands?: ToolList | readonly (SlashItem | RichTextEditorItem | string)[]
  searchSlashCommands?: (query: string, context: SearchContext) => Promise<readonly (SlashItem | RichTextEditorItem | string)[]>
  saveState?: SaveState
  onRetrySave?: () => void
  agentExcerpt?: boolean
}

type Tool = {
  id: string
  label: string
  icon?: unknown
  shortcut?: string
  hint?: string
  group?: string
  swatch?: string
  destructive?: boolean
  separator?: boolean
  custom?: RichTextEditorItem
  blockAction?: "copy" | "duplicate" | "delete" | "up" | "down"
  command?: EditorCommand
  panel?: Panel
}
type Choice = Tool & { mention?: MentionItem; keywords?: string[]; emoji?: string }

const linkTool: Tool = { id: "link", label: "Link", panel: "link" }
const fixedTools: Tool[] = [
  { id: "bold", label: "Bold", command: { type: "mark", mark: "bold" } },
  { id: "italic", label: "Italic", command: { type: "mark", mark: "italic" } },
  { id: "underline", label: "Underline", command: { type: "mark", mark: "underline" } },
  linkTool,
  { id: "insert", label: "Insert", panel: "insert" },
  { id: "table-tools", label: "Table tools", panel: "table" },
  { id: "more", label: "More", panel: "more" },
  { id: "heading", label: "Turn into", panel: "heading" },
  { id: "color", label: "Text colour", panel: "color" },
  { id: "highlight", label: "Highlight", panel: "highlight" },
  { id: "find", label: "Find and replace", panel: "find" },
  { id: "align", label: "Alignment", panel: "align" },
]
const markTools: Tool[] = ([
  ["strike", "Strikethrough"], ["code", "Inline code"], ["subscript", "Subscript"], ["superscript", "Superscript"],
] as const).map(([mark, label]) => ({ id: mark, label, command: { type: "mark", mark } }))
const blocks: Tool[] = ([
  ["paragraph", "Text"], ["bulletList", "Bulleted list"], ["orderedList", "Numbered list"],
  ["taskList", "Task list"], ["quote", "Quote"], ["codeBlock", "Code block"],
  ["details", "Toggle"], ["callout", "Note callout"], ["warning", "Warning callout"], ["success", "Success callout"],
] as const).map(([block, label]) => ({ id: block, label, command: { type: "block", block } }))
const headings: Tool[] = Array.from({ length: 6 }, (_, index) => ({
  id: `heading-${index + 1}`, label: `Heading ${index + 1}`, hint: "#".repeat(index + 1),
  command: { type: "block", block: "heading", level: index + 1 },
}))
const blockHints: Record<string, string> = {
  bulletList: "-", orderedList: "1.", taskList: "[]", quote: ">", codeBlock: "```",
}
const insertImage: Tool = { id: "image", label: "Image", panel: "image" }
const insertTable: Tool = { id: "insert-table", label: "Table", panel: "table-picker" }
const insertDivider: Tool = { id: "rule", label: "Divider", hint: "---", command: { type: "rule" } }
const insertEmoji: Tool = { id: "emoji-picker", label: "Emoji", panel: "emoji-picker" }
const slashTools: Tool[] = [
  ...headings.map(tool => ({ ...tool, group: "Text" })),
  ...blocks.slice(1).map(tool => ({ ...tool, group: "Blocks", hint: blockHints[tool.id] })),
  ...[insertTable, insertImage, insertDivider, { id: "hard-break", label: "Line break", command: { type: "hardBreak" } } satisfies Tool, linkTool]
    .map(tool => ({ ...tool, group: "Insert" })),
]
const insertTools = [insertImage, insertTable, insertDivider, ...["callout", "warning", "success", "details", "codeBlock"]
  .flatMap(id => blocks.filter(tool => tool.id === id)), insertEmoji]
const tableTools: Tool[] = ([
  ["addRowBefore", "Insert row above", "Row"], ["addRowAfter", "Insert row below", "Row"], ["deleteRow", "Delete row", "Row"],
  ["addColumnBefore", "Insert column before", "Column"], ["addColumnAfter", "Insert column after", "Column"], ["deleteColumn", "Delete column", "Column"],
  ["mergeCells", "Merge cells", "Cell"], ["splitCell", "Split cell", "Cell"],
  ["toggleHeader", "Toggle header row", "Table"], ["deleteTable", "Delete table", "Table"],
] as const).map(([action, label, group]) => ({
  id: action, label, group, destructive: action === "deleteTable", command: { type: "table", action },
}))
const alignTools: Tool[] = (["start", "center", "end", "justify"] as const).map(value => ({
  id: `align-${value}`, label: `Align ${value}`, command: { type: "align", value },
}))
const moreTools: Tool[] = [
  ...markTools, ...blocks.slice(0, 1), ...slashTools, insertEmoji,
  ...fixedTools.filter(tool => ["color", "find", "insert", "align"].includes(tool.id)),
  ...alignTools,
  ...(["auto", "ltr", "rtl"] as const).map((value): Tool => ({
    id: `direction-${value}`, label: { auto: "Automatic direction", ltr: "Left to right", rtl: "Right to left" }[value],
    command: { type: "direction", value },
  })),
  ...(Object.keys(stylePresets) as (keyof typeof stylePresets)[]).flatMap(mark => Object.keys(stylePresets[mark]).map((value): Tool => ({
    id: `${mark}-${value}`, label: `${mark.charAt(0).toUpperCase()}${mark.slice(1)} · ${value}`,
    group: mark === "highlight" ? "Highlight" : mark === "color" ? "Text colour" : undefined,
    swatch: mark === "color" || mark === "highlight" ? (stylePresets[mark] as Record<string, string>)[value] : undefined,
    command: { type: "mark", mark, value },
  }))),
  { id: "unlink", label: "Remove link", command: { type: "unlink" } },
  { id: "indent", label: "Indent", command: { type: "indent" } },
  { id: "outdent", label: "Outdent", command: { type: "outdent" } },
  { id: "clear-format", label: "Clear formatting", command: { type: "clearFormat" } },
  { id: "undo", label: "Undo", command: { type: "undo" } },
  { id: "redo", label: "Redo", command: { type: "redo" } },
  { id: "clear", label: "Clear draft", panel: "clear" },
]

const emptyJSON: DocumentV1 = { version: 1, type: "doc", blocks: [{ type: "paragraph", content: [] }] }
const statusLabels: Record<SaveState, string> = { idle: "", saving: "Saving…", saved: "Saved", error: "Couldn’t save" }
const panelLabels: Record<Panel, string> = {
  more: "Formatting commands", insert: "Insert block", table: "Table commands", link: "Edit link",
  image: "Insert image", clear: "Clear draft?", mention: "People", slash: "Insert block",
  emoji: "Emoji", block: "Block actions", "turn-into": "Turn into", "table-picker": "Insert table",
  find: "Find and replace", color: "Text colour", highlight: "Highlight", heading: "Turn into",
  align: "Alignment", "emoji-picker": "Emoji",
}

const shortcuts: Partial<Record<string, string>> = {
  bold: "Mod+B", italic: "Mod+I", underline: "Mod+U", strike: "Mod+Shift+X", code: "Mod+E",
  link: "Mod+K", undo: "Mod+Z", redo: "Mod+Shift+Z", find: "Mod+F", "hard-break": "Shift+Enter",
}
const toolById = new Map([...fixedTools, ...moreTools, ...tableTools].map(tool => [tool.id, { ...tool, shortcut: shortcuts[tool.id] }]))
const defaultToolbar = ["undo", "redo", "|", "heading", "|", "bold", "italic", "underline", "strike", "code", "|",
  "link", "color", "|", "bulletList", "orderedList", "taskList", "|", "align", "|", "insert", "|", "more"]
const composerToolbar = ["bold", "italic", "link", "bulletList", "code", "more"]
const defaultBubble = ["heading", "|", "bold", "italic", "underline", "strike", "code", "|", "link", "color"]
const blockTools: Tool[] = [
  { id: "turn-into", label: "Turn into", panel: "turn-into" },
  { id: "duplicate", label: "Duplicate", blockAction: "duplicate" },
  { id: "copy", label: "Copy block", blockAction: "copy" },
  { id: "move-up", label: "Move up", blockAction: "up" },
  { id: "move-down", label: "Move down", blockAction: "down" },
  { id: "delete", label: "Delete block", blockAction: "delete" },
]
async function editorEmoji(feature: EditorOptions["features"]) {
  const custom = feature?.emoji
  return typeof custom === "object" ? Object.entries(custom).slice(0, 500).map(([name, emoji]) =>
    ({ id: `emoji:${name}`, label: `:${name}:`, emoji })) :
    (await import("$lib/components/keyframery/core/rich-text-editor-emoji-core")).emojiChoices
}
const optionLabel = (labels: RichTextEditorLabels | undefined, key: string, fallback = key) =>
  labels?.[key] ?? labels?.[fallback] ?? fallback
const localized = <T extends Tool>(tool: T, options: RichTextEditorOptions): T => ({
  ...tool,
  label: optionLabel(options.labels, tool.id, tool.label),
  shortcut: tool.shortcut ?? shortcuts[tool.id],
  group: tool.group ? optionLabel(options.labels, tool.group) : undefined,
})
const markdownMarks = new Set(["bold", "italic", "strike", "code", "link"])
const agentMarks = new Set(["bold", "italic", "underline", "strike", "code", "subscript", "superscript"])
const agentBlocks = new Set(["paragraph", "heading", "quote", "codeBlock", "bulletList", "orderedList", "taskList"])
const agentActions = ["setValue", "insertText", "toggleMark", "setBlock", "insertLink", "clear"] as const

function available(tool: Tool, options: RichTextEditorOptions) {
  const command = tool.command
  const features = options.features
  if ((options.enableTables === false || features?.tables === false) &&
    (command?.type === "table" || tool.panel === "table" || tool.panel === "table-picker")) return false
  if (features?.images === false && (tool.panel === "image" || command?.type === "image")) return false
  if (features?.link === false && (tool.panel === "link" || command?.type === "link" || tool.id === "unlink")) return false
  if (features?.find === false && tool.panel === "find") return false
  if (features?.tasks === false && command?.type === "block" && command.block === "taskList") return false
  if (features?.details === false && command?.type === "block" && command.block === "details") return false
  if (features?.callouts === false && command?.type === "block" && ["callout", "warning", "success"].includes(command.block)) return false
  if (features?.textAlign === false && (command?.type === "align" || tool.panel === "align")) return false
  if (features?.emoji === false && tool.panel === "emoji-picker") return false
  if (features?.codeBlock === false && command?.type === "block" && command.block === "codeBlock") return false
  if (features?.color === false && (tool.id.startsWith("color-") || tool.panel === "color" && features?.highlight === false)) return false
  if (features?.highlight === false && (tool.panel === "highlight" || tool.id.startsWith("highlight-"))) return false
  if (command?.type === "block" && command.block === "heading") {
    const heading = options.starterKit && options.starterKit.heading
    const levels: readonly number[] = options.headingLevels ?? (heading ? heading.levels : undefined) ?? [1, 2, 3]
    if (!levels.includes(command.level ?? 1)) return false
  }
  const starter = options.starterKit
  const starterFeature = tool.panel === "link" ? "link"
    : tool.panel === "heading" ? "heading"
      : command?.type === "rule" ? "horizontalRule"
        : command?.type === "undo" || command?.type === "redo" ? "undoRedo"
          : command?.type === "block" ? (command.block === "quote" ? "blockquote" : command.block)
            : command?.type === "mark" ? command.mark : command?.type === "hardBreak" ? "hardBreak" : undefined
  const isStarterFeature = starterFeature !== undefined && ["link", "heading", "horizontalRule", "undoRedo", "blockquote", "codeBlock",
    "bulletList", "orderedList", "bold", "italic", "strike", "underline", "code", "hardBreak"].includes(starterFeature)
  if (isStarterFeature && (starter === false || starter && Reflect.get(starter, starterFeature) === false)) return false
  if (options.format === "markdown" && (tool.panel === "color" || tool.panel === "highlight" ||
    tool.panel === "align" || command?.type === "align" || command?.type === "direction" ||
    command?.type === "block" && ["details", "callout", "warning", "success"].includes(command.block) ||
    command?.type === "mark" && !markdownMarks.has(command.mark))) return false
  return true
}

function matchesChoice(tool: Choice, query: string) {
  return [tool.label, ...(tool.keywords ?? [])].some(text => text.toLowerCase().includes(query.toLowerCase()))
}

function matchesShortcut(event: KeyboardEvent, shortcut: string | undefined) {
  if (!shortcut) return false
  const keys = shortcut.toLowerCase().split("+")
  const finalKey = keys.pop()
  if (finalKey !== event.key.toLowerCase() && (!finalKey || !/^\d$/.test(finalKey) || event.code !== `Digit${finalKey}`)) return false
  const mac = /mac|iphone|ipad/i.test((event.view ?? window).navigator.platform)
  return event.metaKey === (keys.includes("meta") || keys.includes("mod") && mac) &&
    event.ctrlKey === (keys.includes("ctrl") || keys.includes("mod") && !mac) &&
    event.shiftKey === keys.includes("shift") && event.altKey === keys.includes("alt")
}

function customTool(item: RichTextEditorItem): Choice {
  return { id: item.id, label: item.label, icon: item.icon, shortcut: item.shortcut, keywords: item.keywords, custom: item }
}

function toolsFor(items: ToolList, options: RichTextEditorOptions) {
  const tools = items.flatMap((item, index): Tool[] => {
    if (item === "|") return [{ id: `separator-${index}`, label: "", separator: true }]
    const tool = typeof item === "string" ? toolById.get(item) : customTool(item)
    return tool && available(tool, options) ? [localized(tool, options)] : []
  })
  return tidyTools(tools)
}

function tidyTools(tools: Tool[]) {
  return tools.filter((tool, index) => !tool.separator || index > 0 && index < tools.length - 1 && !tools[index - 1]?.separator)
}

function choicesFor(items: RichTextEditorOptions["slashCommands"], options: RichTextEditorOptions): Choice[] {
  return (items ?? []).flatMap<Choice>(item => {
    if (typeof item === "string") {
      const tool = toolById.get(item)
      return tool ? [localized(tool, options)] : []
    }
    if (!item || typeof item.id !== "string" || !item.id || typeof item.label !== "string") return []
    if ("run" in item && typeof item.run === "function") return [localized(customTool(item), options)]
    if ("command" in item && item.command &&
      ["mark", "block", "align", "direction", "hardBreak", "rule", "table", "link", "image", "insertText"].includes(item.command.type) &&
      !(item.command.type === "table" && item.command.action !== "insert")) {
      return [localized({ id: `app:${item.id}`, label: item.label, keywords: item.keywords, command: item.command }, options)]
    }
    return []
  }).map(tool => ({ ...tool, group: tool.group ?? optionLabel(options.labels, "Custom") }))
}

function excerptOf(text: string, locale?: string) {
  let segmenter: Intl.Segmenter
  try {
    segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" })
  } catch {
    segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })
  }
  let count = 0
  for (const segment of segmenter.segment(text)) {
    if (count++ === 160) return text.slice(0, segment.index)
  }
  return text
}

function initialHTML(value: Value, options: RichTextEditorOptions) {
  if (typeof value === "string") return ""
  try {
    return writePreviewHTML(readJSON(value, options))
  } catch {
    return ""
  }
}

function editorSettings(options: RichTextEditorOptions) {
  return {
    label: options.label ?? optionLabel(options.labels, "editor", "Rich text editor"),
    placeholder: optionLabel(options.labels, "emptyDocument", "Start writing…"),
    layout: options.layout ?? "document",
    toolbar: options.toolbar === false || options.toolbar === "hidden" ? "hidden"
      : options.toolbarSticky || options.toolbar === "sticky" ? "sticky" : "inline",
    labels: options.labels,
    dragHandle: options.features?.dragHandle !== false,
    findEnabled: options.features?.find !== false,
    counts: options.counts ?? "both",
    saveState: options.saveState ?? "idle",
    readOnly: !!(options.readOnly || options.disabled),
    disabled: !!options.disabled,
    invalid: !!options.invalid,
    floatingToolbar: options.floatingToolbar !== false && options.bubbleMenu !== false,
    markdownShortcuts: options.markdownShortcuts !== false,
    enableTables: options.enableTables !== false && options.features?.tables !== false,
    enableMentions: options.enableMentions !== false && options.features?.mentions !== false,
    enableSlashMenu: options.enableSlashMenu !== false,
    agentExcerpt: !!options.agentExcerpt,
    dir: options.dir,
  }
}

type EditorState = ReturnType<typeof editorSettings> & {
  value: Value
  expanded: boolean
  view: EditorViewState | null
  initialHTML: string
  toolbarStop: string | null
  floatingStop: string | null
  floatingFocused: boolean
  floatingPresent: boolean
  highlight: string | null
  panel: Panel | null
  panelLeaving: boolean
  choices: Choice[]
  searchStatus: string
  preview: boolean
  previewHTML: string
  uploads: Parameters<NonNullable<EditorOptions["onUploadStateChange"]>>[0]
  tools: Tool[]
  bubbles: Tool[]
  visibleTools: Tool[]
  overflow: Tool[]
  bubbleOverflow: Tool[]
  visibleBubbles: Tool[]
  tableSize: { rows: number; cols: number }
  blockAvailable: boolean
  tableAvailable: boolean
  contextCode: HTMLElement | null
  activity: Record<string, { active: boolean; disabled: boolean }>
}
type ToolProps = { value: string }
type ChoiceProps = { value: string; label?: string }
const flag = (value: unknown) => value ? "" : undefined
const inlinePanels: readonly Panel[] = ["mention", "slash", "emoji"]
const menuPanels: readonly Panel[] = ["more", "insert", "table", "block", "turn-into", "color", "highlight", "heading", "align", "emoji-picker"]
const isInline = (panel: Panel | null) => panel !== null && inlinePanels.includes(panel)
const popupSlot: Partial<Record<Panel, string>> = {
  more: "slash-menu", insert: "slash-menu", slash: "slash-menu", emoji: "slash-menu", heading: "slash-menu",
  color: "slash-menu", highlight: "slash-menu", align: "slash-menu", "emoji-picker": "slash-menu", mention: "mention-list", link: "link-popover",
  table: "table-menu", "table-picker": "table-picker", block: "block-menu", "turn-into": "block-menu", find: "find-bar",
}
const showsSelectionTools = (state: EditorState) => !!(state.floatingToolbar && state.view &&
  (state.view.focused || state.floatingFocused) && state.view.bookmark.anchor !== state.view.bookmark.head &&
  !state.panel && !state.readOnly && !state.preview && !state.view.composing)
type Exit = { cancel?: () => void }

const richTextEditor = definePrimitive({
  name: "rich-text-editor",
  options: {
    format: "string", value: "value", defaultValue: "value", onValueChange: "callback",
    label: "string", labelledBy: "string", describedBy: "string", placeholder: "string", locale: "string", dir: "string",
    readOnly: "boolean", disabled: "boolean", required: "boolean", invalid: "boolean",
    layout: "string", toolbar: "value", toolbarSticky: "boolean", bubbleMenu: "value", labels: "value", counts: "string", saveState: "string", onRetrySave: "callback",
    extensions: "value", starterKit: "value", features: "value", headingLevels: "value", onReady: "callback", maxLength: "number",
    expanded: "boolean", defaultExpanded: "boolean", onExpandedChange: "callback",
    floatingToolbar: "boolean", markdownShortcuts: "boolean", spellCheck: "boolean", autoCorrect: "string",
    autoCapitalize: "string", enableTables: "boolean", enableMentions: "boolean", enableSlashMenu: "boolean",
    linkPolicy: "value", imagePolicy: "value", uploadImage: "action", maxImageBytes: "number",
    searchMentions: "action", slashCommands: "value", searchSlashCommands: "action",
    onFocusChange: "callback", onSelectionChange: "callback", onUploadStateChange: "callback",
    onImportWarning: "callback", agentExcerpt: "boolean",
  },
  controlled: ["value", "expanded"],
  state: (options: RichTextEditorOptions): EditorState => {
    const value = options.value ?? options.defaultValue ?? ((options.format ?? "json") === "json" ? emptyJSON : "")
    return {
      ...editorSettings(options), value, expanded: options.expanded ?? options.defaultExpanded ?? false,
      view: null, initialHTML: options.readOnly ? initialHTML(value, options) : "",
      toolbarStop: null, floatingStop: null, floatingFocused: false, floatingPresent: false,
      highlight: null, panel: null, panelLeaving: false, choices: [], searchStatus: "",
      preview: false, previewHTML: "", uploads: [],
      tools: toolsFor(Array.isArray(options.toolbar) ? options.toolbar : options.layout === "composer" ? composerToolbar : defaultToolbar, options),
      bubbles: toolsFor(Array.isArray(options.bubbleMenu) ? options.bubbleMenu : defaultBubble, options),
      visibleTools: [], overflow: [], visibleBubbles: [], bubbleOverflow: [], tableSize: { rows: 2, cols: 2 }, blockAvailable: false, tableAvailable: false, contextCode: null, activity: {},
    }
  },
  sync: (options) => ({
    ...editorSettings(options),
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.expanded === undefined ? {} : { expanded: options.expanded }),
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const canFocusTool = ({ key }: { key: string }) => !store.get().activity[key]?.disabled
    const toolbar = createRovingFocus(context, {
      slot: "command", key: "toolbarStop", orientation: () => "horizontal", loop: () => true, focusable: canFocusTool,
    })
    const floating = createRovingFocus(context, {
      slot: "floating-command", key: "floatingStop", orientation: () => "horizontal", loop: () => true, focusable: canFocusTool,
    })
    const menuTypeahead = createTypeahead()
    const list = createListbox(context, {
      key: "highlight", focus: "virtual",
      onHighlight: key => {
        for (const slot of ["slash-item", "mention-option"]) {
          context.element(slot, key ?? "")?.scrollIntoView({ block: "nearest" })
        }
      },
    })
    let editor: EditorController | undefined
    let opener: HTMLElement | undefined
    let keyboardAnchor: HTMLElement | undefined
    let hoveredBlock: HTMLElement | null = null
    let blockPosition: number | undefined
    let grabbedBlock: { position: number; revision: number } | undefined
    let draggedBlock: { position: number; revision: number } | undefined
    let hoveredCell: HTMLElement | null = null
    let hoveredCode: HTMLElement | null = null
    let codeTakingFocus = false
    let imageEdit = false
    const labelFor = (key: string, fallback = key) => optionLabel(context.options().labels, key, fallback)
    const panelLabel = (panel: Panel) => labelFor(panel, panelLabels[panel])
    const toolFor = (id: string, state = store.get()) =>
      state.tools.find(tool => tool.id === id) ?? state.bubbles.find(tool => tool.id === id) ??
      (toolById.has(id) ? localized(toolById.get(id)!, context.options()) : undefined)
    const railState = () => {
      const current = editor?.editor
      const { $from } = current?.state.selection ?? {}
      const parent = $from?.parent
      const block = parent?.type.name === "heading" ? `heading-${parent.attrs.level}`
        : parent?.type.name === "codeBlock" ? "codeBlock"
        : current?.isActive("blockquote") ? "quote"
        : ["taskList", "bulletList", "orderedList", "callout", "details"].find(id => current?.isActive(id)) ?? "paragraph"
      const color = current?.getAttributes("textStyle").color
      const justify = parent?.attrs.textAlign
      const blockLabel = block === "codeBlock" ? labelFor("blockTypeCode", "Code") : toolFor(block)?.label ?? labelFor("paragraph", "Text")
      return {
        blockLabel,
        textColor: Object.values(stylePresets.color).find(value => value === color && value !== "inherit"),
        alignment: justify === "left" ? "start" : justify === "right" ? "end" : justify || "start",
      }
    }
    const syncActivity = (view: EditorViewState) => {
      if (!editor) return {}
      const activity: EditorState["activity"] = {}
      const state = store.get()
      for (const tool of [...state.tools, ...state.bubbles, ...state.choices]) {
        if (!tool.custom || tool.id in activity) continue
        activity[tool.id] = {
          active: tool.custom.isActive?.(editor.editor) ?? false,
          disabled: tool.custom.isDisabled?.(editor.editor) ?? false,
        }
      }
      for (const id of ["bulletList", "orderedList", "taskList", "link"]) {
        activity[id] = { active: editor.editor.isActive(id), disabled: false }
      }
      activity.undo = { active: false, disabled: !view.canUndo }
      activity.redo = { active: false, disabled: !view.canRedo }
      return activity
    }
    let request: AbortController | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let activeQuery: EditorQuery | null = null
    let starting = false
    let changing = false
    let updateQueued = false
    let dismissed = ""
    let proposedReplacement: RichTextValue | null = null
    let proposedQuery: EditorQuery | null = null
    let linkBookmark: EditorBookmark | undefined
    let insertBelow: EditorBookmark | undefined
    let confirmationRevision: number | undefined
    let modalReturnsToEditor = false
    let panelExit: Exit | undefined
    let floatingExit: Exit | undefined
    const modalFinalFocus = () => modalReturnsToEditor || !opener?.isConnected ? editor?.view.dom : opener

    const queryToken = (query: EditorQuery | null) => query ? `${query.kind}:${query.revision}:${query.from}:${query.to}:${query.query}` : ""
    const stopSearch = () => {
      clearTimeout(timer)
      request?.abort()
      request = undefined
      activeQuery = null
    }
    const updateOptions = () => {
      if (starting || changing) {
        if (!updateQueued) queueMicrotask(() => {
          updateQueued = false
          updateOptions()
        })
        updateQueued = true
        return
      }
      if (!editor) return
      const options = context.options()
      editor.update({
        ...options, ...engineCallbacks, format: options.format ?? "json", value: options.value,
        label: options.label ?? labelFor("editor", "Rich text editor"),
        labelledBy: options.labelledBy ?? context.element("label")?.id,
        describedBy: options.describedBy ?? context.element("description")?.id,
      })
      if (store.get().readOnly && store.get().panel) close()
    }
    const close = (focus = false) => {
      if (activeQuery) dismissed = queryToken(activeQuery)
      const { panel, panelLeaving } = store.get()
      if (!panel || panelLeaving) return
      if (panel === "find") editor?.find("")
      stopSearch()
      proposedReplacement = null
      proposedQuery = null
      linkBookmark = undefined
      insertBelow = undefined
      confirmationRevision = undefined
      const finish = () => store.set({ panel: null, panelLeaving: false, choices: [], highlight: null, searchStatus: "" })
      const slot = popupSlot[panel]
      const surface = slot ? context.element(slot) : undefined
      if (surface) {
        const exit: Exit = {}
        panelExit = exit
        store.set({ panelLeaving: true })
        exit.cancel = animateOut(surface, () => {
          if (panelExit !== exit) return
          panelExit = undefined
          finish()
        })
      } else finish()
      if (focus && panel !== "image" && panel !== "clear") {
        const target = opener ?? keyboardAnchor
        queueMicrotask(() => target?.isConnected ? target.focus() : editor?.focus())
      }
    }
    const showChoices = (panel: Panel, choices: Choice[], searchStatus = "") => {
      panelExit?.cancel?.()
      panelExit = undefined
      const unique = Array.from(new Map(choices.map(choice => [choice.id, choice])).values())
      store.set({ panel, panelLeaving: false, choices: unique, searchStatus, highlight: unique[0]?.id ?? null })
      const view = store.get().view
      if (view) store.set({ activity: syncActivity(view) })
    }
    const setPanel = (panel: Panel, event?: Event, query?: EditorQuery) => {
      const options = context.options()
      if (!editor || store.get().readOnly || store.get().view?.composing) return false
      if (panel === "find" && options.features?.find === false) return false
      if (panel === "link" && options.features?.link === false) return false
      if (panel === "image" && options.features?.images === false) return false
      const previous = store.get().panel
      if (previous === "find" && panel !== "find") editor.find("")
      const fromMenu = previous !== null && menuPanels.includes(previous)
      stopSearch()
      if (query || !fromMenu) proposedQuery = query ?? null
      if (panel === "insert" && previous !== "insert") insertBelow = undefined
      confirmationRevision = panel === "clear" ? editor.read().revision : undefined
      modalReturnsToEditor = false
      menuTypeahead.reset()
      const trigger = event?.target instanceof Element ? event.target.closest<HTMLElement>("button") ?? undefined : undefined
      if (!fromMenu) opener = trigger
      else if (trigger?.isConnected && !trigger.closest("[data-slot=rich-text-editor-slash-menu], [data-slot=rich-text-editor-block-menu]")) opener = trigger
      keyboardAnchor = undefined
      imageEdit = panel === "image" && trigger?.dataset.editorAction === "edit-image"
      linkBookmark = panel === "link" ? editor.read().bookmark : undefined
      const document = editor.view.dom.ownerDocument
      const focused = document.activeElement
      if ((panel === "image" || panel === "clear") && !opener && focused instanceof HTMLElement && focused !== document.body) opener = focused
      const panelTools: Partial<Record<Panel, Tool[]>> = {
        more: [...store.get().overflow, ...store.get().bubbleOverflow,
          ...moreTools.filter(tool => !tool.swatch)],
        table: tableTools,
        insert: [...insertTools, ...choicesFor(options.slashCommands, options)],
        block: blockTools,
        "turn-into": [...blocks, ...headings],
        heading: [blocks[0]!, ...headings, ...blocks.slice(1)],
        align: alignTools,
        color: moreTools.filter(tool => tool.swatch),
        highlight: moreTools.filter(tool => tool.id.startsWith("highlight-")),
      }
      const tools = panelTools[panel] ?? []
      if (panel === "table-picker") {
        void editor.prepareTable()
        store.set({ tableSize: { rows: 2, cols: 2 } })
      }
      showChoices(panel, tools.filter(tool => available(tool, options)).map(tool => localized(tool, options)),
        panel === "emoji-picker" ? labelFor("searching", "Searching…") : "")
      if (panel === "emoji-picker") void editorEmoji(options.features).then(choices => {
        if (store.get().panel === panel && !store.get().panelLeaving) showChoices(panel, choices)
      }).catch(() => {
        if (store.get().panel === panel && !store.get().panelLeaving) showChoices(panel, [], labelFor("suggestionsUnavailable", "Suggestions unavailable"))
      })
      return true
    }
    const suggestion = (query: EditorQuery | null) => {
      if (queryToken(query) === queryToken(activeQuery)) return
      const options = context.options()
      stopSearch()
      const panel = store.get().panel
      if (panel && !isInline(panel)) return
      const enabled = query?.kind === "mention"
        ? options.enableMentions !== false && options.features?.mentions !== false && options.format !== "markdown" && !!options.searchMentions
        : query?.kind === "emoji" ? options.features?.emoji !== false : options.enableSlashMenu !== false
      if (!query || !enabled || queryToken(query) === dismissed) {
        if (panel) close()
        return
      }
      activeQuery = query
      const kind = query.kind
      if (kind === "emoji") {
        const noEmoji = labelFor("noEmoji", "No matching emoji")
        showChoices(kind, [], labelFor("searching", "Searching…"))
        void editorEmoji(options.features).then(choices => {
          if (activeQuery !== query) return
          const matches = choices.filter(tool => matchesChoice(tool, query.query))
          showChoices(kind, matches, matches.length ? "" : noEmoji)
        }).catch(() => {
          if (activeQuery === query) showChoices(kind, [], labelFor("suggestionsUnavailable", "Suggestions unavailable"))
        })
        return
      }
      const builtins = (kind === "slash" ? [...slashTools, ...choicesFor(options.slashCommands, options)] : [])
        .map(tool => localized(tool, options)).filter(tool => available(tool, options) && matchesChoice(tool, query.query))
      const search = kind === "mention" ? options.searchMentions : kind === "slash" ? options.searchSlashCommands : undefined
      const noResults = labelFor("noCommands", "No matching commands")
      showChoices(kind, builtins, search ? labelFor("searching", "Searching…") : builtins.length ? "" : noResults)
      if (!search) return
      const controller = new AbortController()
      request = controller
      timer = setTimeout(async () => {
        try {
          const results = await search(query.query, { signal: controller.signal })
          if (controller.signal.aborted || activeQuery !== query) return
          const entries: Choice[] = kind === "mention"
            ? (results as readonly MentionItem[]).filter(item => item && typeof item.id === "string" && !!item.id && typeof item.label === "string")
              .map(mention => ({ id: `person:${mention.id}`, label: mention.label, mention }))
            : choicesFor(results as readonly SlashItem[], options).filter(tool => available(tool, options))
          const all = [...builtins, ...entries]
          showChoices(kind, all, all.length ? "" : (kind === "mention" ? labelFor("noPeople", "No matching people") : noResults))
          announce(all.length ? labelFor(kind === "mention" ? "peopleAvailable" : "commandsAvailable",
            kind === "mention" ? "{count} people available" : "{count} commands available").replace("{count}", String(all.length)) : store.get().searchStatus)
        } catch {
          if (controller.signal.aborted || activeQuery !== query) return
          showChoices(kind, builtins, labelFor("suggestionsUnavailable", "Suggestions unavailable"))
          announce(store.get().searchStatus)
        }
      }, 150)
    }
    const runTool = (id: string, event?: Event, query?: EditorQuery, choice?: Tool) => {
      const tool = choice ?? toolFor(id)
      const state = store.get()
      if (!tool || !available(tool, context.options()) || !editor || state.readOnly || state.view?.composing) return false
      if (tool.panel) {
        if (state.panel === tool.panel && !state.panelLeaving) { close(true); return true }
        return setPanel(tool.panel, event, query)
      }
      if (tool.blockAction) {
        const accepted = editor.block(tool.blockAction, blockPosition)
        if (accepted) close(true)
        return accepted
      }
      const execution: ExecutionOptions = {
        event, focus: !event || !(event instanceof MouseEvent) || event.detail !== 0 || !!state.panel,
        ...(query ? { replaceQuery: query, reason: "slash-command" } : {}),
        insertBelow,
      }
      if (state.panel === "turn-into" && blockPosition !== undefined) {
        editor.editor.commands.setTextSelection(blockPosition + 1)
      }
      if (tool.custom?.isDisabled?.(editor.editor)) return false
      const accepted = tool.custom ? editor.run(tool.custom.run, execution) : !!tool.command && editor.execute(tool.command, execution)
      if (accepted && store.get().panel) close()
      return accepted
    }
    const choose = (id: string, event?: Event) => {
      if (store.get().panelLeaving) return false
      const choice = store.get().choices.find(item => item.id === id)
      if (!choice) return false
      if (choice.emoji) {
        const done = editor?.execute({ type: "insertText", text: choice.emoji }, {
          event, replaceQuery: activeQuery ?? proposedQuery ?? undefined, insertBelow, focus: true,
        }) ?? false
        if (done) close()
        return done
      }
      if (choice.mention && activeQuery) {
        const { id: mentionId, label } = choice.mention
        const done = editor?.execute({ type: "mention", id: mentionId, label }, {
          reason: "insert-mention", event, replaceQuery: activeQuery, focus: true,
        }) ?? false
        if (done) close()
        return done
      }
      return runTool(id, event, activeQuery ?? undefined, choice)
    }
    const keyboard = (event: KeyboardEvent) => {
      if (isComposing(event) || store.get().view?.composing) return false
      const state = store.get()
      if (event.key === "Escape" && state.panel && !state.panelLeaving) {
        close()
        return true
      }
      if (isInline(state.panel) && !state.panelLeaving) {
        if (event.key === "Tab") close()
        else if (event.key === "Enter" && state.highlight) return choose(state.highlight, event)
        else if (list.keydown(event) !== undefined) return true
      }
      if (event.altKey && event.key === "F10") {
        if (floating.items().length) {
          store.set({ floatingFocused: true })
          floating.focus()
        } else toolbar.focus()
        return true
      }
      if (event.altKey && event.shiftKey && (event.code === "KeyB" || event.key.toLowerCase() === "b") && state.dragHandle) {
        const handle = context.element("block-handle")
        revealSelectionBlock()
        handle?.focus()
        return !!handle
      }
      if (event.metaKey || event.ctrlKey) {
        const key = event.key.toLowerCase()
        if (key === "f" && state.findEnabled) return setPanel("find", event)
        if (key === "k") return setPanel("link", event)
      }
      const custom = [...state.tools, ...state.bubbles].find(tool => tool.custom && matchesShortcut(event, tool.shortcut))
      if (custom && runTool(custom.id, event, undefined, custom)) return true
      if (event.key === "Escape" && state.expanded) return change("expanded", false, { reason: "escape-key", event })
      return false
    }
    const engineCallbacks: Pick<EditorOptions, "onChange" | "onState" | "onFocusChange" | "onKeyDown" | "onUploadStateChange"> = {
      onChange(value, reason, event, source) {
        changing = true
        try {
          return change("value", value, { reason, event, ...(source ? { source } : {}) })
        } finally {
          changing = false
        }
      },
      onState(view) {
        store.set({ view, activity: syncActivity(view) })
        syncContextual()
        if (view.focused && !view.composing && !store.get().readOnly) suggestion(view.query)
        else if (activeQuery) close()
      },
      onFocusChange(focused, event) {
        const target = (event as FocusEvent).relatedTarget
        codeTakingFocus = !focused && target instanceof Node && !!context.element("code-toolbar")?.contains(target)
        if (!focused && target instanceof Node && context.element("floating-toolbar")?.contains(target)) {
          store.set({ floatingFocused: true })
        }
        context.options().onFocusChange?.(focused, event)
      },
      onKeyDown: keyboard,
      onUploadStateChange(uploads) {
        const previous = store.get().uploads
        if (uploads.some(job => job.state === "error" && !previous.some(old => old.id === job.id && old.state === "error"))) {
          announce(labelFor("uploadFailed", "Image upload failed. Retry available."))
        }
        store.set({ uploads })
        context.options().onUploadStateChange?.(uploads)
      },
    }
    const ready = () => {
      if (!editor || store.get().readOnly || store.get().view?.composing) throw new Error("Editor is unavailable")
      return editor
    }
    const checkedTarget = (target: EditorTarget | undefined) => {
      if (target === undefined || target === "start" || target === "end") return target
      const current = store.get().view?.bookmark
      if (!target || !current || target.revision !== current.revision || target.anchor !== current.anchor || target.head !== current.head) {
        throw new Error("The editor selection has changed")
      }
      return target
    }
    const mutate = (command: EditorCommand, target?: EditorTarget) => {
      const active = ready()
      if (!active.execute(command, { target: checkedTarget(target), focus: false, source: "agent" })) {
        throw new Error("The editor refused the change")
      }
    }
    const anchor = (panel?: Panel, selected = false) => {
      if (panel === "find") {
        const rail = context.element("toolbar")
        const viewport = context.element("viewport")
        const surface = rail ?? viewport
        return surface ? {
          getBoundingClientRect() {
            const rect = surface.getBoundingClientRect()
            const top = Math.max(rect.top, 0)
            const height = rail && rect.bottom > top ? rect.bottom - top : 0
            return new DOMRect(rect.left, top, rect.width, height)
          },
        } : null
      }
      if (opener && panel && !isInline(panel)) return opener
      const current = editor
      if (!current) return null
      return {
        getBoundingClientRect() {
          const { from, to, head } = current.view.state.selection
          if (selected && from !== to) {
            const { node: start, offset: startOffset } = current.view.domAtPos(from)
            const { node: end, offset: endOffset } = current.view.domAtPos(to)
            const range = current.view.dom.ownerDocument.createRange()
            range.setStart(start, startOffset)
            range.setEnd(end, endOffset)
            return range.getBoundingClientRect()
          }
          const rect = current.view.coordsAtPos(head)
          return new DOMRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top)
        },
      }
    }
    const bindPanel = (el: HTMLElement, panel?: Panel, selected = false) => {
      // The modal slots live inside the SDK Dialog or AlertDialog content.
      const modal = panel === "image" || panel === "clear"
      if (panel && isInline(panel)) queueActiveDescendant()
      if (panel === "link" || panel === "image") {
        const form = el.querySelector("form")
        form?.setAttribute("data-agent-hidden", "")
      }
      const unplace = modal ? undefined : position(() => {
        const target = anchor(panel, selected)
        if (!selected || !target || !editor) return target
        return { getBoundingClientRect() {
          const rect = target.getBoundingClientRect()
          const content = editor!.view.dom.getBoundingClientRect()
          const width = el.offsetWidth
          const half = width / 2
          const center = Math.min(content.right - half, Math.max(content.left + half, rect.left + rect.width / 2))
          return new DOMRect(center, rect.top, 0, rect.height)
        } }
      }, el, {
        side: selected ? "top" : "bottom",
        align: panel === "find" ? "end" : selected ? "center" : "start", sideOffset: 8, collisionPadding: 8,
      })
      const scroll = el.querySelector("[data-editor-slash-scroll]")
      const fade = () => {
        if (scroll) scroll.toggleAttribute("data-scroll-fade", scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 2)
      }
      const sizing = scroll ? new ResizeObserver(fade) : undefined
      if (scroll) {
        sizing?.observe(scroll)
        scroll.addEventListener("scroll", fade)
      }
      const unlayer = panel && !modal ? bindLayer(el, {
        contains: target => !!opener?.contains(target) || (isInline(store.get().panel) && !!editor?.view.dom.contains(target)),
        onDismiss: reason => close(reason === "escape-key"),
      }) : undefined
      if (panel && !isInline(panel) && !modal) queueMicrotask(() => {
        if (el.isConnected) (el.querySelector<HTMLElement>("input, [data-autofocus], [autofocus], [data-table-rows][tabindex='0']") ?? el).focus()
      })
      const submit = (event: Event) => {
        event.preventDefault()
        if (!(event.target instanceof HTMLFormElement)) return
        const form = new FormData(event.target)
        const get = (name: string) => String(form.get(name) ?? "")
        let done = false
        if (panel === "link") {
          done = editor?.execute({ type: "link", href: get("href"), text: get("text") || undefined, title: get("title") || undefined },
            { event, focus: true, replaceQuery: proposedQuery ?? undefined, insertBelow, target: linkBookmark }) ?? false
        } else if (panel === "image") {
          const file = form.get("file")
          if (imageEdit && editor) {
            const align = get("align")
            const width = form.get("width") ? Number(get("width")) : undefined
            done = editor.execute({ type: "imageSettings", src: get("src"), alt: get("alt"),
              decorative: get("decorative") === "on", width,
              align: align === "center" || align === "end" ? align : "start" }, { event, focus: true })
          } else if (file instanceof File && file.size && editor) {
            done = (!insertBelow || editor.read().revision === insertBelow.revision) && editor.upload([file], {
              alt: get("alt"), decorative: get("decorative") === "on", event, replaceQuery: proposedQuery ?? undefined, position: insertBelow?.head,
            })
          } else {
            done = editor?.execute({ type: "image", src: get("src"), alt: get("alt"), decorative: get("decorative") === "on" },
              { event, focus: true, replaceQuery: proposedQuery ?? undefined, insertBelow }) ?? false
          }
        }
        if (done) {
          modalReturnsToEditor = panel === "image"
          close()
        } else {
          if (panel !== "link" && panel !== "image") return
          const message = panel === "link" ? labelFor("linkError", "Enter a valid link and display text or select text in the editor.")
            : labelFor("imageError", "Use a permitted image and supply alt text or mark it decorative.")
          const error = el.querySelector<HTMLElement>("[data-editor-form-error]")
          if (error) error.textContent = message
          announce(message)
        }
      }
      const click = (event: MouseEvent) => {
        const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-editor-action]") : null
        const action = button?.dataset.editorAction
        if (action === "cancel") close(true)
        if (action === "copy-link" || action === "open-link") {
          const href = editor?.read().link?.href
          if (!href) return
          if (action === "copy-link") void el.ownerDocument.defaultView?.navigator.clipboard?.writeText(href).catch(() => {})
          else el.ownerDocument.defaultView?.open(href, "_blank", "noopener,noreferrer")
        }
        if (action === "find-next" || action === "find-previous") editor?.findNext(action === "find-next" ? 1 : -1)
        if (action === "replace" || action === "replace-all") {
          editor?.replaceMatch(el.querySelector<HTMLInputElement>("input[name=replace]")?.value ?? "", action === "replace-all")
        }
        const size = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-table-rows][data-table-cols]") : null
        if (panel === "table-picker" && size && editor?.execute({ type: "table", action: "insert",
          rows: Number(size.dataset.tableRows), columns: Number(size.dataset.tableCols) }, {
          event, focus: true, replaceQuery: proposedQuery ?? undefined, insertBelow,
        })) close()
        if (action === "unlink" || action === "removeImage") {
          if (editor?.execute({ type: action }, { event, focus: true, target: action === "unlink" ? linkBookmark : undefined })) {
            modalReturnsToEditor = action === "removeImage"
            close()
          }
        }
        if (action === "confirm-clear") {
          if (editor?.read().revision !== confirmationRevision) {
            announce(labelFor("draftChanged", "The draft changed. Review it before clearing."))
            close(true)
            return
          }
          const replacement = proposedReplacement
          if (replacement) {
            void editor?.setValue(replacement, { event, source: "agent", confirmed: true }).then(done => {
              if (proposedReplacement !== replacement) return
              if (done) close(true)
              else announce(labelFor("refusedChange", "The editor refused the change"))
            })
          } else if (editor?.execute({ type: "clear" }, { event, focus: true })) close()
        }
      }
      const keys = (event: KeyboardEvent) => {
        if (modal || isComposing(event) || store.get().panelLeaving) return
        const panel = store.get().panel
        if (panel === "find" && event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault()
          if (event.target.name === "replace") editor?.replaceMatch(event.target.value)
          else editor?.findNext(event.shiftKey ? -1 : 1)
          return
        }
        if (panel === "table-picker" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
          const { rows, cols } = store.get().tableSize
          const direction = getComputedStyle(el).direction === "rtl" ? -1 : 1
          const nextRows = Math.min(5, Math.max(1, rows + (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0)))
          const nextCols = Math.min(5, Math.max(1, cols + (event.key === "ArrowRight" ? direction : event.key === "ArrowLeft" ? -direction : 0)))
          event.preventDefault()
          store.set({ tableSize: { rows: nextRows, cols: nextCols } })
          el.querySelector<HTMLElement>(`[data-table-rows="${nextRows}"][data-table-cols="${nextCols}"]`)?.focus()
          return
        }
        if (event.key === "Escape") {
          event.preventDefault()
          close(true)
        } else if (panel && menuPanels.includes(panel)) {
          if (event.key === "Tab") close()
          else if ((event.key === "Enter" || event.key === " ") && store.get().highlight) {
            event.preventDefault()
            choose(store.get().highlight!, event)
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault()
            list.move(event.key === "Home" ? "first" : "last", event)
          } else if (isTypeaheadKey(event)) {
            const { choices, highlight } = store.get()
            const current = choices.findIndex(choice => choice.id === highlight)
            const match = menuTypeahead(event.key, choices.map(choice => choice.label), current)
            const choice = choices[match]
            if (choice) {
              event.preventDefault()
              list.highlight(choice.id, { event })
            }
          } else list.keydown(event)
        }
      }
      const fileChange = (event: Event) => {
        if (panel !== "image" || !(event.target instanceof HTMLInputElement) || event.target.name !== "file") return
        const filename = el.querySelector("[data-editor-file-name]")
        if (filename) filename.textContent = event.target.files?.[0]?.name ?? ""
      }
      const input = (event: Event) => {
        if (panel === "find" && event.target instanceof HTMLInputElement && event.target.name === "find") editor?.find(event.target.value)
      }
      const sizeHover = (event: PointerEvent) => {
        if (panel !== "table-picker" || !(event.target instanceof Element)) return
        const cell = event.target.closest<HTMLElement>("[data-table-rows][data-table-cols]")
        if (!cell) return
        const rows = Number(cell.dataset.tableRows), cols = Number(cell.dataset.tableCols)
        if (rows !== store.get().tableSize.rows || cols !== store.get().tableSize.cols) store.set({ tableSize: { rows, cols } })
      }
      el.addEventListener("change", fileChange)
      el.addEventListener("input", input)
      el.addEventListener("pointermove", sizeHover)
      el.addEventListener("submit", submit)
      el.addEventListener("click", click)
      el.addEventListener("keydown", keys)
      return () => {
        unlayer?.()
        unplace?.()
        sizing?.disconnect()
        scroll?.removeEventListener("scroll", fade)
        el.removeEventListener("change", fileChange)
        el.removeEventListener("input", input)
        el.removeEventListener("pointermove", sizeHover)
        el.removeEventListener("submit", submit)
        el.removeEventListener("click", click)
        el.removeEventListener("keydown", keys)
      }
    }
    const selectedElement = () => {
      if (!editor) return null
      const point = editor.view.domAtPos(editor.view.state.selection.head)
      return point.node instanceof HTMLElement ? point.node : point.node.parentElement
    }
    const topLevelBlock = (element: Element | null) => {
      if (!editor || !element || !editor.view.dom.contains(element)) return null
      let block = element
      while (block.parentElement && block.parentElement !== editor.view.dom) block = block.parentElement
      return block instanceof HTMLElement && block.parentElement === editor.view.dom ? block : null
    }
    const pointOf = (block: HTMLElement) => {
      if (!editor) return undefined
      const inside = editor.view.posAtDOM(block, 0)
      const point = editor.view.state.doc.resolve(inside)
      const offset = point.depth === 0 ? inside : point.before(1)
      if (editor.view.nodeDOM(offset) === block) return offset
      // A decoration can add a DOM sibling without adding a document position.
      let position: number | undefined
      editor.view.state.doc.forEach((_, offset) => {
        if (position === undefined && editor?.view.nodeDOM(offset) === block) position = offset
      })
      return position
    }
    const placeContext = (slot: "block-handle" | "block-insert" | "code-toolbar" | "image-toolbar" | "cell-tools", target: HTMLElement | null) => {
      const element = context.element(slot)
      const root = context.element("root")
      if (!element || !root) return
      element.toggleAttribute("data-intent", !!target)
      if (!target) return
      const rect = target.getBoundingClientRect()
      const rtl = getComputedStyle(root).direction === "rtl"
      const gutter = slot === "block-handle" || slot === "block-insert"
      const width = element.offsetWidth || 24
      const start = rtl ? rect.right : rect.left
      const end = rtl ? rect.left : rect.right
      const rootRect = root.getBoundingClientRect()
      const gutterGap = 4
      const pairWidth = width * 2 + gutterGap
      const viewportWidth = root.ownerDocument.documentElement.clientWidth
      const desiredPair = rtl ? start + gutterGap : start - pairWidth - gutterGap
      const pairFits = desiredPair >= 0 && desiredPair + pairWidth <= viewportWidth
      const pair = pairFits ? desiredPair : rtl ? end + gutterGap : end - pairWidth - gutterGap
      const gutterLeft = pair + ((slot === "block-handle") === !rtl ? width + gutterGap : 0)
      const endInset = slot === "cell-tools" ? 12 : 4
      const desired = gutter ? gutterLeft : rtl ? end + endInset : end - width - endInset
      const min = gutter ? 0 : rootRect.left + 3
      const max = (gutter ? viewportWidth : rootRect.right - 3) - width
      const firstLine = gutter ? target.querySelector("p, h1, h2, h3, h4, h5, h6, summary, pre") ?? target : target
      const line = firstLine.getBoundingClientRect()
      const lineHeight = parseFloat(getComputedStyle(firstLine).lineHeight) || 24
      const codeAbove = slot === "code-toolbar" && root.clientWidth <= 448 && rect.top > element.offsetHeight + 8
      const top = gutter ? line.top + (lineHeight - element.offsetHeight) / 2
        : codeAbove ? rect.top - element.offsetHeight - 4 : rect.top + 3
      element.toggleAttribute("data-code-above", codeAbove)
      element.style.setProperty("--rich-text-editor-context-x", `${Math.min(max, Math.max(min, desired))}px`)
      element.style.setProperty("--rich-text-editor-context-y", `${top}px`)
    }
    const placeGutter = (block: HTMLElement | null) => {
      placeContext("block-insert", block)
      placeContext("block-handle", block)
    }
    const revealSelectionBlock = () => {
      hoveredBlock = topLevelBlock(selectedElement())
      blockPosition = hoveredBlock ? pointOf(hoveredBlock) : undefined
      if (!store.get().blockAvailable) store.set({ blockAvailable: true })
      placeGutter(hoveredBlock)
    }
    const syncContextual = () => {
      if (!editor) return
      const state = store.get()
      const viewport = context.element("viewport")
      const coarse = viewport?.ownerDocument.defaultView?.matchMedia("(pointer: coarse)").matches
      if (state.readOnly || state.preview || !state.view?.ready) {
        for (const part of ["block-insert", "block-handle", "code-toolbar", "image-toolbar", "cell-tools"] as const) placeContext(part, null)
        return
      }
      if (state.dragHandle) {
        if (hoveredBlock && !hoveredBlock.isConnected) hoveredBlock = null
        if (coarse && state.view.focused && state.panel !== "block" && state.panel !== "turn-into" && !insertBelow) revealSelectionBlock()
        else placeGutter(hoveredBlock)
      }
      const current = state.view.inTable || state.view.codeLanguage !== undefined ? selectedElement() : null
      const codeTools = context.element("code-toolbar")
      const codeFocused = codeTakingFocus || codeTools?.contains(codeTools.ownerDocument.activeElement) ||
        codeTools?.querySelector("[aria-expanded=true]")
      const selectedCode = state.view.focused || codeFocused ? current?.closest<HTMLElement>("pre") : null
      const code = hoveredCode?.isConnected ? hoveredCode
        : codeFocused && state.contextCode?.isConnected ? state.contextCode : selectedCode
      if (state.contextCode !== code) store.set({ contextCode: code })
      const selectedImage = state.view.image ? editor.view.nodeDOM(editor.view.state.selection.from) : null
      placeContext("code-toolbar", code ?? null)
      placeContext("image-toolbar", selectedImage instanceof HTMLElement ? selectedImage : null)
      const currentCell = state.view.inTable ? current?.closest<HTMLElement>("td,th") : undefined
      const cellTools = context.element("cell-tools")
      const cellFocused = state.panel === "table" || cellTools === cellTools?.ownerDocument.activeElement
      const cell = !state.enableTables ? null : hoveredCell?.isConnected ? hoveredCell : state.view.focused || cellFocused ? currentCell : null
      if (state.tableAvailable !== !!cell) store.set({ tableAvailable: !!cell })
      placeContext("cell-tools", cell ?? null)
    }
    const bindContext = (element: HTMLElement, kind: "block-handle" | "block-insert" | "cell-tools" | "code-toolbar" | "image-toolbar") => {
      queueMicrotask(syncContextual)
      const window = element.ownerDocument.defaultView
      window?.addEventListener("scroll", syncContextual, true)
      window?.addEventListener("resize", syncContextual)
      const grab = () => {
        const position = hoveredBlock ? pointOf(hoveredBlock) : blockPosition
        grabbedBlock = position !== undefined && editor ? { position, revision: editor.read().revision } : undefined
      }
      const release = () => { grabbedBlock = undefined }
      const startDrag = (event: DragEvent) => {
        if (!grabbedBlock) grab()
        if (!grabbedBlock || !event.dataTransfer) {
          event.preventDefault()
          return
        }
        draggedBlock = grabbedBlock
        event.dataTransfer.setData("application/x-kf-editor-block", String(draggedBlock.position))
        event.dataTransfer.effectAllowed = "move"
        if (hoveredBlock) event.dataTransfer.setDragImage(hoveredBlock, 0, 0)
        element.toggleAttribute("data-dragging", true)
      }
      const stopDrag = () => {
        draggedBlock = undefined
        release()
        element.removeAttribute("data-dragging")
        context.element("viewport")?.removeAttribute("data-editor-drop")
      }
      const click = (event: MouseEvent) => {
        const action = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-editor-action]")?.dataset.editorAction : undefined
        if (kind === "code-toolbar" && action === "copy-code") {
          const code = (store.get().contextCode ?? selectedElement()?.closest("pre"))?.textContent
          if (code) void window?.navigator.clipboard?.writeText(code).then(() => announce(labelFor("codeCopied", "Code copied"))).catch(() => {})
        }
        if (kind === "image-toolbar" && action === "edit-image") setPanel("image", event)
      }
      const keepCodeSelection = (event: MouseEvent) => {
        if (event.target instanceof Element && event.target.closest('[data-editor-action="copy-code"]')) event.preventDefault()
      }
      const codeFocusSettled = () => {
        codeTakingFocus = false
        queueMicrotask(syncContextual)
      }
      if (kind === "code-toolbar") {
        element.addEventListener("mousedown", keepCodeSelection)
        element.addEventListener("focusout", codeFocusSettled)
      }
      if (kind === "block-handle") {
        element.addEventListener("pointerdown", grab)
        window?.addEventListener("pointerup", release, true)
        element.addEventListener("dragstart", startDrag)
        element.addEventListener("dragend", stopDrag)
      }
      element.addEventListener("click", click)
      return () => {
        window?.removeEventListener("scroll", syncContextual, true)
        window?.removeEventListener("resize", syncContextual)
        element.removeEventListener("pointerdown", grab)
        window?.removeEventListener("pointerup", release, true)
        element.removeEventListener("dragstart", startDrag)
        element.removeEventListener("dragend", stopDrag)
        element.removeEventListener("click", click)
        element.removeEventListener("mousedown", keepCodeSelection)
        element.removeEventListener("focusout", codeFocusSettled)
        if (kind === "block-handle") stopDrag()
      }
    }
    const bindViewportEvents = (element: HTMLElement) => {
      const owner = element.ownerDocument
      let root: HTMLElement | undefined
      let disposed = false
      const mouse = (event: PointerEvent) => {
        if (!(event.target instanceof Element) || event.pointerType === "touch" || store.get().readOnly || draggedBlock || grabbedBlock && event.buttons) return
        const state = store.get()
        if (state.panel === "block" || state.panel === "turn-into" || state.panel === "table" || insertBelow) return
        const block = topLevelBlock(event.target)
        const cell = event.target.closest<HTMLElement>("th,td")
        const code = event.target.closest<HTMLElement>("pre")
        if (block) {
          if (hoveredBlock !== block) {
            hoveredBlock = block
            blockPosition = pointOf(block)
            if (!state.blockAvailable) store.set({ blockAvailable: true })
            placeGutter(block)
          }
          if (cell !== hoveredCell || code !== hoveredCode) {
            hoveredCell = cell
            hoveredCode = code
            syncContextual()
          }
        } else if (!event.target.closest("[data-slot=rich-text-editor-block-handle], [data-slot=rich-text-editor-block-insert], [data-slot=rich-text-editor-cell-tools], [data-slot=rich-text-editor-code-toolbar]")) {
          const blockRect = hoveredBlock?.getBoundingClientRect()
          // Keep the controls reachable across the short gap from their content.
          if (blockRect && event.clientY >= blockRect.top && event.clientY <= blockRect.bottom && element.contains(event.target)) return
          const codeTools = context.element("code-toolbar")
          if (hoveredCode && codeTools?.hasAttribute("data-code-above")) {
            const controls = codeTools.getBoundingClientRect()
            const code = hoveredCode.getBoundingClientRect()
            if (event.clientX >= controls.left && event.clientX <= controls.right &&
              event.clientY >= controls.top && event.clientY <= code.top) return
          }
          leave()
        }
      }
      const leave = () => {
        const { panel } = store.get()
        if (draggedBlock || grabbedBlock || panel === "block" || panel === "turn-into" || panel === "table" || insertBelow) return
        hoveredBlock = null
        hoveredCell = null
        hoveredCode = null
        if (store.get().blockAvailable) store.set({ blockAvailable: false })
        syncContextual()
      }
      const dropTarget = (event: DragEvent) => {
        const block = topLevelBlock(event.target instanceof Element ? event.target : null)
          ?? topLevelBlock(owner.elementFromPoint(event.clientX, event.clientY))
        const rect = block?.getBoundingClientRect()
        const after = !!rect && event.clientY > rect.top + rect.height / 2
        return { block, rect, after }
      }
      const dragOver = (event: DragEvent) => {
        if (draggedBlock === undefined) return
        event.preventDefault()
        event.stopImmediatePropagation()
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move"
        const { rect, after } = dropTarget(event)
        if (!rect) {
          element.removeAttribute("data-editor-drop")
          return
        }
        // Keep the indicator outside the document so ProseMirror leaves it in place.
        const viewport = element.getBoundingClientRect()
        element.style.setProperty("--rte-drop-x", `${rect.left - viewport.left + element.scrollLeft}px`)
        element.style.setProperty("--rte-drop-y", `${(after ? rect.bottom - 2 : rect.top) - viewport.top + element.scrollTop}px`)
        element.style.setProperty("--rte-drop-width", `${rect.width}px`)
        element.setAttribute("data-editor-drop", after ? "after" : "before")
      }
      const dragLeave = (event: DragEvent) => {
        if (!(event.relatedTarget instanceof Node) || !element.contains(event.relatedTarget)) element.removeAttribute("data-editor-drop")
      }
      const drop = (event: DragEvent) => {
        const source = draggedBlock
        if (source === undefined || !editor) return
        event.preventDefault()
        event.stopImmediatePropagation()
        const { block, after } = dropTarget(event)
        const position = block ? pointOf(block) : undefined
        if (position !== undefined && block && editor.read().revision === source.revision) {
          const size = editor.view.state.doc.nodeAt(position)?.nodeSize ?? 0
          editor.block("move", source.position, position + (after ? size : 0))
        }
        draggedBlock = undefined
        element.removeAttribute("data-editor-drop")
      }
      const click = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest("a[href]") : null
        if (!link || !editor?.view.dom.contains(link) || store.get().readOnly || event.metaKey || event.ctrlKey) return
        event.preventDefault()
        queueMicrotask(() => {
          if (!editor?.read().link) return
          if (setPanel("link", event)) keyboardAnchor = editor.view.dom
        })
      }
      // Some adapters bind the viewport before it becomes a child of the root.
      queueMicrotask(() => {
        if (disposed) return
        root = context.element("root") ?? element.closest<HTMLElement>("[data-slot=rich-text-editor]") ?? element
        root.addEventListener("pointermove", mouse)
        root.addEventListener("pointerleave", leave)
      })
      element.addEventListener("dragover", dragOver, true)
      element.addEventListener("dragleave", dragLeave, true)
      element.addEventListener("drop", drop, true)
      element.addEventListener("click", click)
      return () => {
        disposed = true
        root?.removeEventListener("pointermove", mouse)
        root?.removeEventListener("pointerleave", leave)
        element.removeEventListener("dragover", dragOver, true)
        element.removeEventListener("dragleave", dragLeave, true)
        element.removeEventListener("drop", drop, true)
        element.removeEventListener("click", click)
      }
    }
    const observeTools = (element: HTMLElement, bubble = false) => {
      let previousWidth = -1
      let previousItems: Tool[] | undefined
      let content: HTMLElement | undefined
      const measureRoot = () => bubble ? element
        : context.element("root") ?? element.closest<HTMLElement>("[data-slot=rich-text-editor]") ?? element
      const window = element.ownerDocument.defaultView
      const sticky = () => {
        if (bubble || store.get().toolbar !== "sticky") {
          element.removeAttribute("data-stuck")
          return
        }
        const root = measureRoot()
        const composer = element.closest("[data-editor-composer-row]")
        const rail = (composer ?? element).getBoundingClientRect()
        const bounds = root.getBoundingClientRect()
        const footer = root.querySelector("[data-editor-footer]")
        const bottom = footer?.getBoundingClientRect().top ?? bounds.bottom
        const stuck = composer ? bottom - rail.bottom > 2 : rail.top - bounds.top > 2
        element.toggleAttribute("data-stuck", stuck)
      }
      const update = () => {
        sticky()
        const root = measureRoot()
        const state = store.get()
        const tools = bubble ? state.bubbles : state.tools
        const target = root.querySelector<HTMLElement>("[data-slot=rich-text-editor-editable]") ?? undefined
        if (bubble && content !== target) {
          if (content) resize.unobserve(content)
          content = target
          if (content) resize.observe(content)
        }
        const style = getComputedStyle(element)
        const padding = bubble ? 8 : parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
        const width = (bubble ? Math.min(content?.clientWidth ?? 0, element.ownerDocument.documentElement.clientWidth - 16) : element.clientWidth) - padding
        if (width <= 0 || width === previousWidth && tools === previousItems) return
        previousWidth = width
        previousItems = tools
        const keyWidth = bubble ? 28 : parseFloat(style.getPropertyValue("--rte-row")) || 32
        const sizes: Record<string, number> = bubble
          ? { heading: root.clientWidth <= 448 ? 80 : 96, insert: 42, align: 44 }
          : { heading: 106, insert: 42, align: 44 }
        const fits = (items: Tool[]) => items.reduce((sum, tool) =>
          sum + (tool.separator ? (bubble ? 5 : 9) : sizes[tool.id] ?? keyWidth), 0) <= width
        let visible = tools
        let overflow: Tool[] = []
        if (!fits(tools)) {
          const more = tools.find(tool => tool.id === "more") ?? toolFor("more")!
          const compact = !bubble && width < 400 && state.layout === "document" && !Array.isArray(context.options().toolbar)
          const insert = compact ? tools.find(tool => tool.id === "insert") : undefined
          const items = tidyTools(tools.filter(tool => tool.id !== "more" &&
            (!compact || !["undo", "redo", "insert"].includes(tool.id))))
          const tail = insert && fits([insert, more]) ? [insert, more] : [more]
          let count = 0
          while (count < items.length && fits([...tidyTools(items.slice(0, count + 1)), ...tail])) count++
          visible = [...tidyTools(items.slice(0, count)), ...tail]
          overflow = tidyTools(tools.filter(tool => !visible.includes(tool)))
        }
        store.set(bubble ? { visibleBubbles: visible, bubbleOverflow: overflow } : { visibleTools: visible, overflow })
      }
      const resize = new ResizeObserver(update)
      resize.observe(element)
      const stop = store.subscribe(update)
      if (!bubble) window?.addEventListener("scroll", sticky, true)
      queueMicrotask(update)
      return () => {
        stop()
        resize.disconnect()
        if (!bubble) window?.removeEventListener("scroll", sticky, true)
      }
    }
    const updateActiveDescendant = () => {
        const editable = editor?.view.dom
      const { panel, panelLeaving } = store.get()
        if (editable) {
          const inline = isInline(panel) && !panelLeaving
          const id = inline ? list.activeId(store.get()) : undefined
          const listElement = inline ? context.element(panel === "mention" ? "mention-list" : "slash-menu") : undefined
          if (id && editable.ownerDocument.getElementById(id)) editable.setAttribute("aria-activedescendant", id)
          else editable.removeAttribute("aria-activedescendant")
          if (listElement?.id) editable.setAttribute("aria-controls", listElement.id)
          else editable.removeAttribute("aria-controls")
        }
    }
    let queued = false
    const queueActiveDescendant = () => {
      if (queued) return
      queued = true
      queueMicrotask(() => {
        queued = false
        updateActiveDescendant()
      })
    }
    context.onDestroy(store.subscribe(queueActiveDescendant))
    context.onDestroy(store.subscribe(() => {
      const state = store.get()
      if (showsSelectionTools(state)) {
        floatingExit?.cancel?.()
        floatingExit = undefined
        if (!state.floatingPresent) store.set({ floatingPresent: true })
      } else if (state.floatingPresent && !floatingExit) {
        const surface = context.element("floating-toolbar")
        if (!surface) {
          store.set({ floatingPresent: false })
          return
        }
        const exit: Exit = {}
        floatingExit = exit
        exit.cancel = animateOut(surface, () => {
          if (floatingExit !== exit) return
          floatingExit = undefined
          store.set({ floatingPresent: false })
        })
      }
    }))
    // Following adapters call sync on every store write. Build the tool arrays only when
    // options arrive, so measuring the toolbar cannot invalidate its own input.
    context.onOptions(options => {
      store.set({
        tools: toolsFor(Array.isArray(options.toolbar) ? options.toolbar : options.layout === "composer" ? composerToolbar : defaultToolbar, options),
        bubbles: toolsFor(Array.isArray(options.bubbleMenu) ? options.bubbleMenu : defaultBubble, options),
      })
      updateOptions()
    })
    context.onDestroy(stopSearch)
    context.onDestroy(() => { panelExit?.cancel?.(); floatingExit?.cancel?.() })
    return {
      toolbar, floating, list, bindPanel, choose, runTool, dismissPanel: close, modalFinalFocus, queueActiveDescendant,
      labelFor, panelLabel, toolFor, railState, bindToolbar: observeTools, bindContext,
      imageEditing() { return imageEdit },
      isGutterInsert() { return insertBelow !== undefined },
      showsPlaceholder() { return context.options().features?.placeholder !== false },
      openTable(event?: Event) {
        if (hoveredCell && editor && editor.view.state.selection.empty && hoveredCell !== selectedElement()?.closest("td,th")) {
          editor.editor.commands.setTextSelection(editor.view.posAtDOM(hoveredCell, 0) + 1)
        }
        return setPanel("table", event)
      },
      openBlockInsert(event?: Event) {
        if (!editor || blockPosition === undefined) return false
        const node = editor.view.state.doc.nodeAt(blockPosition)
        if (!node || !setPanel("insert", event)) return false
        const boundary = blockPosition + node.nodeSize
        insertBelow = { anchor: boundary, head: boundary, revision: editor.read().revision }
        store.set({ blockAvailable: true })
        return true
      },
      openBlock(event?: Event) {
        if (hoveredBlock) blockPosition = pointOf(hoveredBlock)
        if (blockPosition === undefined) revealSelectionBlock()
        return blockPosition !== undefined && setPanel("block", event)
      },
      setCodeLanguage(language: string) {
        const code = store.get().contextCode
        if (!code || !editor || !code.isConnected) return
        const position = editor.view.posAtDOM(code.querySelector("code") ?? code, 0)
        editor.execute({ type: "setCodeLanguage", language }, {
          focus: true, target: { anchor: position, head: position, revision: editor.read().revision },
        })
      },
      bindRoot(el: HTMLElement) {
        prepareAnnouncements(el.ownerDocument)
        let lastSave = store.get().saveState
        const stopBubbles = observeTools(el, true)
        const stop = store.subscribe(() => {
          const { saveState } = store.get()
          if (saveState !== lastSave && (saveState === "error" || saveState === "saved")) announce(labelFor(`save-${saveState}`, statusLabels[saveState]))
          lastSave = saveState
        })
        return () => { stop(); stopBubbles() }
      },
      mount(el: HTMLElement) {
        const options = context.options()
        starting = true
        try {
          editor = mountEditor(el, {
            ...options, ...engineCallbacks, format: options.format ?? "json", value: store.get().value,
            label: options.label ?? labelFor("editor", "Rich text editor"),
            labelledBy: options.labelledBy ?? context.element("label")?.id,
            describedBy: options.describedBy ?? context.element("description")?.id,
          })
        } finally {
          starting = false
        }
        const unbindViewport = bindViewportEvents(el)
        return () => {
          unbindViewport()
          stopSearch()
          editor?.destroy()
          editor = undefined
        }
      },
      focusEditor() { editor?.focus() },
      toggleExpanded(event?: Event) {
        return change("expanded", !store.get().expanded, { reason: "press", event })
      },
      togglePreview() {
        const state = store.get()
        if (state.view?.composing || !editor) return
        const preview = !state.preview
        store.set({ preview, previewHTML: preview ? writePreviewHTML(editor.readDocument()) : "" })
        if (!preview) queueMicrotask(() => editor?.focus())
      },
      uploadAction(id: string, action: "retry" | "remove" | "complete", alt = "", decorative = false) {
        if (action === "retry") editor?.retryUpload(id)
        if (action === "remove") editor?.removeUpload(id)
        if (action === "complete") editor?.completeUpload(id, alt, decorative)
      },
      summary() {
        const state = store.get()
        const view = state.view
        return {
          label: labelFor("summary", "{editor} summary").replace("{editor}", state.label), wordCount: view?.wordCount ?? 0, characterCount: view?.characterCount ?? 0,
          activeMarks: view?.activeMarks ?? [], excerpt: state.agentExcerpt ? view?.excerpt : undefined,
        }
      },
      async setValue(value: RichTextValue) {
        const active = ready()
        if (!value || !["json", "html", "markdown"].includes(value.format)) throw new Error("Invalid editor value")
        let candidate: RichTextValue
        try {
          candidate = structuredClone(value)
        } catch {
          throw new Error("Invalid editor value")
        }
        const accepted = await active.setValue(candidate, {
          source: "agent",
          requestApproval() {
            if (!setPanel("clear")) return false
            proposedReplacement = candidate
            return true
          },
        })
        if (!accepted) throw new Error("The editor refused the change")
      },
      insertText(text: string, target: EditorTarget = "end") {
        if (typeof text !== "string" || !text || text.length > 250_000) throw new Error("Invalid editor text")
        const point = checkedTarget(target)
        if (typeof point === "object" && point.anchor !== point.head) throw new Error("Replacement requires approval")
        mutate({ type: "insertText", text }, point)
      },
      toggleMark(mark: Mark["type"], target?: EditorTarget) {
        if (!agentMarks.has(mark)) throw new Error("Unknown editor mark")
        mutate({ type: "mark", mark }, target)
      },
      setBlock(block: Extract<EditorCommand, { type: "block" }>["block"] | { type: Extract<EditorCommand, { type: "block" }>["block"]; level?: number; language?: string }, target?: EditorTarget) {
        const name = typeof block === "string" ? block : block?.type
        if (!agentBlocks.has(name)) throw new Error("Unknown editor block")
        mutate({ type: "block", block: name, ...(typeof block === "object" ? { level: block.level, language: block.language } : {}) }, target)
      },
      insertLink(link: Omit<Extract<EditorCommand, { type: "link" }>, "type">, target?: EditorTarget) {
        if (!link || typeof link.href !== "string") throw new Error("Invalid editor link")
        const point = checkedTarget(target)
        const current = ready().read().bookmark
        if (link.text && (typeof point === "object" ? point.anchor !== point.head : !point && current.anchor !== current.head)) {
          throw new Error("Replacement requires approval")
        }
        mutate({ ...link, type: "link" }, point)
      },
      clear() {
        ready()
        setPanel("clear")
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      role: "group",
      state: (state, { api }) => ({
        ...state, dismissPanel: api.dismissPanel, modalFinalFocus: api.modalFinalFocus, labelFor: api.labelFor,
        tablePanel: state.panel === "table", setCodeLanguage: api.setCodeLanguage,
      }),
      attrs: (state) => ({
        "aria-label": state.label, dir: state.dir, "data-layout": state.layout, "data-toolbar": state.toolbar,
        "data-expanded": flag(state.expanded), "data-readonly": flag(state.readOnly), "data-invalid": flag(state.invalid),
        "data-disabled": flag(state.disabled), "data-preview": flag(state.preview),
        "data-empty": flag(state.view?.empty), "data-composing": flag(state.view?.composing),
        "data-floating-toolbar": flag(state.floatingToolbar), "data-markdown-shortcuts": flag(state.markdownShortcuts),
        "data-enable-tables": flag(state.enableTables), "data-enable-mentions": flag(state.enableMentions),
        "data-enable-slash-menu": flag(state.enableSlashMenu),
      }),
      bind: (el, part) => part.api.bindRoot(el),
    }),
    label: slot({ attrs: (_state, part) => ({ id: `${part.id}-label` }) }),
    description: slot({ attrs: (_state, part) => ({ id: `${part.id}-description` }) }),
    viewport: slot({
      state: (state) => ({ html: state.initialHTML, ready: state.view?.ready ?? false }),
      attrs: (state) => ({ hidden: flag(state.preview) }),
      bind: (el, part) => part.api.mount(el),
    }),
    placeholder: slot({
      state: (state) => ({ text: state.placeholder }),
      attrs: (state, { api }) => ({ "aria-hidden": "true", hidden: flag(!api.showsPlaceholder() || !(state.view?.empty ?? true) || state.readOnly || state.preview || state.uploads.length > 0) }),
    }),
    toolbar: slot({
      role: "toolbar",
      focus: { none: "The toolbar commands own the roving stop." },
      keys: { none: "The toolbar commands route arrow keys through roving focus." },
      present: (state) => !state.readOnly && state.toolbar !== "hidden",
      state: (state, { api }) => ({ tools: state.visibleTools, ...api.railState(), labelFor: api.labelFor }),
      attrs: (state) => ({ "aria-label": optionLabel(state.labels, "toolbar", "Formatting") }),
      bind: (el, { api }) => api.bindToolbar(el),
    }),
    "toolbar-group": slot({ role: "group" }),
    separator: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    command: slot<ToolProps>({
      role: "button", focus: "roving", props: { value: "key" },
      attrs: (state, part) => {
        const tool = part.api.toolFor(part.key, state)
        const command = tool?.command
        const pressed = command?.type === "mark" ? state.view?.marks[command.mark] ?? false
          : tool?.custom || command?.type === "block" || part.key === "link" ? state.activity[part.key]?.active ?? false : undefined
        const disabled = state.disabled || state.activity[part.key]?.disabled
        return {
          type: "button", "aria-label": tool?.label ?? part.key,
          "aria-pressed": pressed === undefined ? undefined : String(pressed), "data-mixed": flag(pressed === "mixed"),
          "aria-haspopup": tool?.panel ? (["link", "image", "clear", "find", "table-picker"].includes(tool.panel) ? "dialog" : "menu") : undefined,
          "aria-expanded": tool?.panel ? String(state.panel === tool.panel) : undefined,
          "data-open": flag(!!tool?.panel && state.panel === tool.panel), "data-command": part.key,
          tabindex: part.api.toolbar.tabIndex(state, part),
          "aria-disabled": disabled ? "true" : undefined, "data-disabled": flag(disabled),
        }
      },
      press: ({ api, key }, event) => api.runTool(key, event),
      on: {
        mousedown: event => event.preventDefault(),
        keydown: (event, { api, el }) => {
          if (event.key === "ArrowDown" && el?.hasAttribute("aria-haspopup")) {
            event.preventDefault()
            api.runTool(el.dataset.command!, event)
          } else if (el) api.toolbar.keydown(event, el)
        },
      },
      bind: (el, part) => part.api.toolbar.bind(el, part),
    }),
    "insert-trigger": slot({
      role: "button", focus: "native",
      attrs: (state) => ({ type: "button", "aria-haspopup": "menu", "aria-expanded": String(state.panel === "insert"), disabled: flag(state.readOnly) }),
      press: ({ api }, event) => api.runTool("insert", event),
      on: { mousedown: event => event.preventDefault() },
    }),
    "floating-toolbar": slot({
      role: "toolbar", focus: { none: "The formatting buttons own the roving stop." },
      keys: { none: "The selection commands route arrow keys through roving focus." },
      present: (state) => state.floatingPresent,
      state: (state, { api }) => ({ tools: state.visibleBubbles, ...api.railState(), labelFor: api.labelFor }),
      attrs: (state) => ({ "aria-label": optionLabel(state.labels, "bubbleMenu", "Selection formatting"), "data-open": "" }),
      on: {
        focusin: (_event, { store }) => store.set({ floatingFocused: true }),
        focusout: (event, { el, store }) => {
          const target = (event as FocusEvent).relatedTarget
          if (!(target instanceof Node) || !el?.contains(target)) queueMicrotask(() => {
            if (!el?.contains(el.ownerDocument.activeElement)) store.set({ floatingFocused: false })
          })
        },
      },
      bind: (el, { api }) => api.bindPanel(el, undefined, true),
    }),
    "floating-command": slot<ToolProps>({
      role: "button", focus: "roving", props: { value: "key" },
      attrs: (state, part) => {
        const tool = part.api.toolFor(part.key, state)
        const command = tool?.command
        const pressed = command?.type === "mark" ? state.view?.marks[command.mark] ?? false
          : tool?.custom || command?.type === "block" || part.key === "link" ? state.activity[part.key]?.active ?? false : undefined
        const disabled = state.disabled || state.activity[part.key]?.disabled
        return {
          type: "button", "aria-label": tool?.label,
          "aria-pressed": pressed === undefined ? undefined : String(pressed), "data-mixed": flag(pressed === "mixed"),
          "data-command": part.key,
          "aria-haspopup": tool?.panel ? (["link", "image", "clear", "find", "table-picker"].includes(tool.panel) ? "dialog" : "menu") : undefined,
          "aria-expanded": tool?.panel ? String(state.panel === tool.panel) : undefined,
          "aria-disabled": disabled ? "true" : undefined, "data-disabled": flag(disabled),
          tabindex: part.api.floating.tabIndex(state, part),
        }
      },
      press: ({ api, key }, event) => api.runTool(key, event),
      on: {
        mousedown: event => event.preventDefault(),
        keydown: (event, { api, el }) => {
          if (event.key === "Escape") api.focusEditor()
          else if (el) api.floating.keydown(event, el)
        },
      },
      bind: (el, part) => part.api.floating.bind(el, part),
    }),
    "slash-menu": slot({
      role: state => isInline(state.panel) ? "listbox" : "menu",
      roles: ["listbox", "menu"],
      focus: "active-descendant",
      keys: { none: "Inline navigation comes from the editor. The mounted explicit menu delegates navigation to the list behavior." },
      present: (state) => state.panel !== null && ["slash", "emoji", "more", "insert", "color", "highlight", "heading", "align", "emoji-picker"].includes(state.panel),
      state: (state, { api }) => ({ choices: state.choices, searchStatus: state.searchStatus, panel: state.panel, labelFor: api.labelFor }),
      attrs: (state, part) => ({
        id: `${part.id}-slash`,
        tabindex: isInline(state.panel) ? undefined : "-1", "aria-label": part.api.panelLabel(state.panel ?? "slash"),
        "aria-activedescendant": isInline(state.panel) ? undefined : part.api.list.activeId(state), "data-open": "", "data-editor-panel": state.panel ?? undefined,
      }),
      bind: (el, { api, store }) => api.bindPanel(el, store.get().panel ?? "slash"),
    }),
    "slash-item": slot<ChoiceProps>({
      role: state => isInline(state.panel) ? "option" : "menuitem",
      roles: ["option", "menuitem"],
      focus: "active-descendant",
      props: { value: "key", label: "string" },
      attrs: (state, part) => ({
        ...part.api.list.attrs(state, part),
        "aria-selected": isInline(state.panel) ? String(state.highlight === part.key) : undefined,
        "aria-disabled": state.activity[part.key]?.disabled ? "true" : undefined,
        "data-agent-confirm": ["delete", "deleteTable", "deleteRow", "deleteColumn"].includes(part.key) ? part.props.label : undefined,
      }),
      press: ({ api, key }, event) => api.choose(key, event),
      on: { mousedown: event => event.preventDefault(), pointermove: (event, { api, key }) => api.list.highlight(key, { event }) },
      bind: (el, part) => {
        const unbind = part.api.list.bind(el, part)
        part.api.queueActiveDescendant()
        return unbind
      },
    }),
    "mention-list": slot({
      role: "listbox", focus: "active-descendant",
      keys: { none: "The editable textbox routes keys to the list behavior." },
      present: (state) => state.panel === "mention",
      state: (state) => ({ choices: state.choices, searchStatus: state.searchStatus }),
      attrs: (_state, part) => ({ id: `${part.id}-mention`, "aria-label": part.api.panelLabel("mention"), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "mention"),
    }),
    "mention-option": slot<ChoiceProps>({
      role: "option", focus: "active-descendant", props: { value: "key", label: "string" },
      attrs: (state, part) => ({ ...part.api.list.attrs(state, part), "aria-selected": String(state.highlight === part.key) }),
      press: ({ api, key }, event) => api.choose(key, event),
      on: { mousedown: event => event.preventDefault(), pointermove: (event, { api, key }) => api.list.highlight(key, { event }) },
      bind: (el, part) => {
        const unbind = part.api.list.bind(el, part)
        part.api.queueActiveDescendant()
        return unbind
      },
    }),
    "table-menu": slot({
      role: "menu", focus: "active-descendant",
      keys: { none: "The mounted menu routes keys to the list behavior." },
      present: (state) => state.panel === "table",
      state: (state) => ({ choices: state.choices }),
      attrs: (state, part) => ({ id: `${part.id}-table`, tabindex: "-1", "aria-label": part.api.panelLabel("table"), "aria-activedescendant": part.api.list.activeId(state), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "table"),
    }),
    "link-popover": slot({
      role: "dialog",
      present: (state) => state.panel === "link",
      state: (state, { api }) => ({ link: state.view?.link, labelFor: api.labelFor }),
      attrs: (_state, { api }) => ({ tabindex: "-1", "aria-label": api.panelLabel("link"), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "link"),
    }),
    "image-dialog": slot({
      present: (state) => state.panel === "image",
      state: (state, { api }) => ({ image: api.imageEditing() ? state.view?.image : undefined, labelFor: api.labelFor }),
      attrs: () => ({ "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "image"),
    }),
    "find-bar": slot({
      role: "group",
      present: state => state.panel === "find",
      state: (state, { api }) => ({ find: state.view?.find, labelFor: api.labelFor }),
      attrs: (_state, { api }) => ({ tabindex: "-1", "aria-label": api.panelLabel("find"), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "find"),
    }),
    "table-picker": slot({
      role: "dialog",
      present: state => state.panel === "table-picker",
      state: (state, { api }) => ({ size: state.tableSize, labelFor: api.labelFor }),
      attrs: (_state, { api }) => ({ tabindex: "-1", "aria-label": api.panelLabel("table-picker"), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "table-picker"),
    }),
    "block-insert": slot({
      role: "button", focus: "native",
      present: state => state.dragHandle && !state.readOnly && !state.preview && !!state.view?.ready,
      attrs: (state, { api }) => ({
        type: "button", tabindex: state.blockAvailable ? "0" : "-1",
        "aria-label": api.labelFor("insertBelow", "Insert block below"), "aria-haspopup": "menu",
        "aria-expanded": String(state.panel === "insert" && api.isGutterInsert()),
      }),
      on: { mousedown: event => event.preventDefault() },
      press: ({ api }, event) => api.openBlockInsert(event),
      bind: (el, { api }) => api.bindContext(el, "block-insert"),
    }),
    "block-handle": slot({
      role: "button", focus: "native",
      present: state => state.dragHandle && !state.readOnly && !state.preview && !!state.view?.ready,
      attrs: (state, { api }) => ({
        type: "button", draggable: "true", tabindex: state.blockAvailable ? "0" : "-1",
        "aria-label": api.panelLabel("block"), "aria-haspopup": "menu",
        "aria-expanded": String(state.panel === "block" || state.panel === "turn-into"),
      }),
      press: ({ api }, event) => api.openBlock(event),
      bind: (el, { api }) => api.bindContext(el, "block-handle"),
    }),
    "block-menu": slot({
      role: "menu", focus: "active-descendant",
      keys: { none: "The mounted menu routes keys to the list behavior." },
      present: state => state.panel === "block" || state.panel === "turn-into",
      state: state => ({ choices: state.choices }),
      attrs: (state, part) => ({
        tabindex: "-1", "aria-label": part.api.panelLabel(state.panel === "turn-into" ? "turn-into" : "block"),
        "aria-activedescendant": part.api.list.activeId(state), "data-open": "",
      }),
      bind: (el, { api, store }) => api.bindPanel(el, store.get().panel === "turn-into" ? "turn-into" : "block"),
    }),
    "cell-tools": slot({
      role: "button", focus: "native",
      present: state => state.tableAvailable && !state.readOnly && !state.preview,
      attrs: (state, { api }) => ({
        type: "button", "aria-haspopup": "menu", "aria-expanded": String(state.panel === "table"),
        "aria-label": api.labelFor("table-tools", "Table tools"), "data-command": "table-tools",
      }),
      on: { mousedown: event => event.preventDefault() },
      press: ({ api }, event) => api.openTable(event),
      bind: (el, { api }) => api.bindContext(el, "cell-tools"),
    }),
    "code-toolbar": slot({
      role: "group",
      present: state => !!state.contextCode && !state.readOnly && !state.preview,
      state: (state, { api }) => ({
        language: state.contextCode?.querySelector("code")?.className.match(/(?:^| )language-([\w+-]+)/)?.[1] ?? "plaintext",
        labelFor: api.labelFor,
      }),
      attrs: (_state, { api }) => ({ "aria-label": api.labelFor("codeTools", "Code block tools") }),
      bind: (el, { api }) => api.bindContext(el, "code-toolbar"),
    }),
    "image-toolbar": slot({
      role: "group",
      present: state => !!state.view?.image && !state.readOnly && !state.preview,
      state: (state, { api }) => ({ image: state.view?.image, labelFor: api.labelFor }),
      attrs: (_state, { api }) => ({ "aria-label": api.labelFor("imageTools", "Image tools") }),
      bind: (el, { api }) => api.bindContext(el, "image-toolbar"),
    }),
    "clear-dialog": slot({
      present: (state) => state.panel === "clear",
      attrs: () => ({ "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "clear"),
    }),
    "upload-status": slot({
      role: "group",
      state: (state) => ({ uploads: state.uploads }),
      attrs: (_state, { api }) => ({ "aria-label": api.labelFor("uploads", "Image uploads") }),
      bind: (el, { api }) => {
        const onSubmit = (event: Event) => {
          if (!(event.target instanceof HTMLFormElement)) return
          event.preventDefault()
          const form = new FormData(event.target)
          api.uploadAction(String(form.get("id")), "complete", String(form.get("alt") ?? ""), form.get("decorative") === "on")
        }
        const onClick = (event: MouseEvent) => {
          const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-upload-action]") : null
          const row = button?.closest<HTMLElement>("[data-upload-id]")
          if (row?.dataset.uploadId && (button?.dataset.uploadAction === "retry" || button?.dataset.uploadAction === "remove")) {
            api.uploadAction(row.dataset.uploadId, button.dataset.uploadAction)
          }
        }
        el.addEventListener("submit", onSubmit)
        el.addEventListener("click", onClick)
        return () => {
          el.removeEventListener("submit", onSubmit)
          el.removeEventListener("click", onClick)
        }
      },
    }),
    status: slot({
      state: (state, { api }) => ({ text: api.labelFor(`save-${state.saveState}`, statusLabels[state.saveState]), saveState: state.saveState, ...api.summary() }),
      attrs: (state) => ({ "data-save-state": state.saveState }),
    }),
    count: slot({
      state: (state, { api }) => ({
        words: state.view?.wordCount ?? 0, characters: state.view?.characterCount ?? 0, counts: state.counts,
        labels: state.labels, labelFor: api.labelFor,
      }),
      attrs: () => ({ "aria-live": "off", dir: "auto" }),
    }),
    preview: slot({
      role: "region",
      present: (state) => state.preview,
      state: (state) => ({ html: state.previewHTML }),
      attrs: (_state, { api }) => ({ "aria-label": api.labelFor("documentPreview", "Document preview") }),
      bind: (el) => {
        for (const child of el.children) child.setAttribute("data-agent-hidden", "")
      },
    }),
    "preview-trigger": slot({
      role: "button", focus: "native",
      state: (state) => ({ pressed: state.preview }),
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.preview), disabled: flag(state.disabled) }),
      press: ({ api }) => api.togglePreview(),
    }),
    "expand-trigger": slot({
      role: "button", focus: "native",
      state: (state) => ({ expanded: state.expanded }),
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.expanded), disabled: flag(state.disabled) }),
      press: ({ api }, event) => api.toggleExpanded(event),
    }),
  }),
  agent: { actions: [...agentActions], secret: true, closed: false, reveals: false },
})

type RichTextEditorSummaryOptions = {
  label?: string
  wordCount?: number
  characterCount?: number
  activeMarks?: Mark["type"][]
  excerpt?: string
}

const richTextEditorSummary = definePrimitive({
  name: "rich-text-editor-summary",
  options: { label: "string", wordCount: "number", characterCount: "number", activeMarks: "list", excerpt: "string" },
  controlled: ["wordCount", "characterCount", "activeMarks", "excerpt"],
  state: (options: RichTextEditorSummaryOptions) => ({ ...options, readOnly: true }),
  sync: (options) => ({ ...options, excerpt: options.excerpt }),
  api: () => ({}),
  slots: slot => ({
    root: slot({ role: "group", attrs: state => ({ "aria-label": state.label ?? "Editor summary" }) }),
  }),
  agent: { actions: [] },
})

export {
  richTextEditor, richTextEditorSummary, excerptOf, matchesChoice,
  type RichTextEditorOptions, type RichTextEditorSummaryOptions, type RichTextEditorItem, type RichTextEditorLabels, type Tool, type Choice,
  type MentionItem, type SlashItem, type SearchContext, type EditorBookmark, type EditorCommand,
  type ChangeReason, type DocumentV1, type RichTextValue,
}
