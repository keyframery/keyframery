/* The editor's UI SDK definition. ProseMirror owns the editable DOM and its history;
   this definition owns the surrounding commands, focus, status and agent surface. */
import {
  announce, bindLayer, createChange, createListbox, createRovingFocus, createTypeahead, definePrimitive,
  isComposing, isTypeaheadKey, position, prepareAnnouncements, type ChangeDetails,
} from "@ui-sdk/core"

import {
  mountEditor, type ChangeReason, type EditorBookmark, type EditorCommand, type EditorController,
  type EditorOptions, type EditorQuery, type EditorTarget, type EditorViewState,
} from "$lib/components/keyframery/core/rich-text-editor-engine-core"
import { readJSON, stylePresets, writePreviewHTML, type DocumentV1, type Mark, type RichTextValue } from "$lib/components/keyframery/core/rich-text-editor-model-core"

type Format = "json" | "html" | "markdown"
type Value = DocumentV1 | string
type Panel = "more" | "insert" | "table" | "link" | "image" | "clear" | "mention" | "slash"
type MentionItem = { id: string; label: string; description?: string }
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
  toolbar?: "inline" | "sticky" | "hidden"
  counts?: "both" | "none" | "words" | "characters"
  floatingToolbar?: boolean
  enableSlashMenu?: boolean
  searchMentions?: (query: string, context: SearchContext) => Promise<readonly MentionItem[]>
  slashCommands?: readonly SlashItem[]
  searchSlashCommands?: (query: string, context: SearchContext) => Promise<readonly SlashItem[]>
  saveState?: SaveState
  agentExcerpt?: boolean
}

type Tool = {
  id: string
  label: string
  glyph?: string
  command?: EditorCommand
  panel?: Panel
}
type Choice = Tool & { mention?: MentionItem; keywords?: string[] }

const linkTool: Tool = { id: "link", label: "Link", glyph: "Link", panel: "link" }
const fixedTools: Tool[] = [
  { id: "bold", label: "Bold", glyph: "B", command: { type: "mark", mark: "bold" } },
  { id: "italic", label: "Italic", glyph: "I", command: { type: "mark", mark: "italic" } },
  { id: "underline", label: "Underline", glyph: "U", command: { type: "mark", mark: "underline" } },
  linkTool,
  { id: "insert", label: "Insert", glyph: "+", panel: "insert" },
  { id: "table-tools", label: "Table tools", glyph: "Table", panel: "table" },
  { id: "more", label: "More", panel: "more" },
]
const markTools: Tool[] = ([
  ["strike", "Strikethrough"], ["code", "Inline code"], ["subscript", "Subscript"], ["superscript", "Superscript"],
] as const).map(([mark, label]) => ({ id: mark, label, command: { type: "mark", mark } }))
const blocks: Tool[] = ([
  ["paragraph", "Paragraph"], ["bulletList", "Bulleted list"], ["orderedList", "Numbered list"],
  ["taskList", "Task list"], ["quote", "Quote"], ["codeBlock", "Code block"],
] as const).map(([block, label]) => ({ id: block, label, command: { type: "block", block } }))
const headings: Tool[] = Array.from({ length: 6 }, (_, index) => ({
  id: `heading-${index + 1}`, label: `Heading ${index + 1}`,
  command: { type: "block", block: "heading", level: index + 1 },
}))
const insertTools: Tool[] = [
  ...headings.slice(0, 2), ...blocks.slice(1),
  { id: "insert-table", label: "Table", command: { type: "table", action: "insert" } },
  { id: "image", label: "Image", panel: "image" },
  { id: "rule", label: "Divider", command: { type: "rule" } },
  { id: "hard-break", label: "Line break", command: { type: "hardBreak" } },
  linkTool,
]
const tableTools: Tool[] = ([
  ["addRowBefore", "Insert row above"], ["addRowAfter", "Insert row below"], ["deleteRow", "Delete row"],
  ["addColumnBefore", "Insert column before"], ["addColumnAfter", "Insert column after"], ["deleteColumn", "Delete column"],
  ["toggleHeader", "Toggle header row"], ["deleteTable", "Delete table"],
] as const).map(([action, label]) => ({ id: action, label, command: { type: "table", action } }))
const moreTools: Tool[] = [
  ...markTools, ...blocks.slice(0, 1), ...headings, ...insertTools.slice(2),
  ...(["start", "center", "end", "justify"] as const).map((value): Tool => ({
    id: `align-${value}`, label: `Align ${value}`, command: { type: "align", value },
  })),
  ...(["auto", "ltr", "rtl"] as const).map((value): Tool => ({
    id: `direction-${value}`, label: { auto: "Automatic direction", ltr: "Left to right", rtl: "Right to left" }[value],
    command: { type: "direction", value },
  })),
  ...(Object.keys(stylePresets) as (keyof typeof stylePresets)[]).flatMap(mark => Object.keys(stylePresets[mark]).map((value): Tool => ({
    id: `${mark}-${value}`, label: `${mark.charAt(0).toUpperCase()}${mark.slice(1)} · ${value}`, command: { type: "mark", mark, value },
  }))),
  ...["typescript", "tsx", "javascript", "jsx", "json", "css", "html", "bash"].map((language): Tool => ({
    id: `code-${language}`, label: `Code · ${language}`, command: { type: "block", block: "codeBlock", language },
  })),
  { id: "unlink", label: "Remove link", command: { type: "unlink" } },
  { id: "indent", label: "Indent", command: { type: "indent" } },
  { id: "outdent", label: "Outdent", command: { type: "outdent" } },
  { id: "clear-format", label: "Clear formatting", command: { type: "clearFormat" } },
  { id: "undo", label: "Undo", command: { type: "undo" } },
  { id: "redo", label: "Redo", command: { type: "redo" } },
  { id: "clear", label: "Clear draft", panel: "clear" },
]

const emptyJSON: DocumentV1 = { version: 1, type: "doc", blocks: [{ type: "paragraph", content: [] }] }
const statusLabels: Record<SaveState, string> = { idle: "", saving: "Saving draft…", saved: "Draft saved", error: "Draft not saved" }
const panelLabels: Record<Panel, string> = {
  more: "Formatting commands", insert: "Insert block", table: "Table commands", link: "Edit link",
  image: "Insert image", clear: "Clear draft?", mention: "People", slash: "Insert block",
}

const toolById = new Map([...fixedTools, ...moreTools, ...tableTools].map(tool => [tool.id, tool]))
const markdownMarks = new Set(["bold", "italic", "strike", "code", "link"])
const agentMarks = new Set(["bold", "italic", "underline", "strike", "code", "subscript", "superscript"])
const agentBlocks = new Set(["paragraph", "heading", "quote", "codeBlock", "bulletList", "orderedList", "taskList"])
const agentActions = ["setValue", "insertText", "toggleMark", "setBlock", "insertLink", "clear"] as const

function available(tool: Tool, options: RichTextEditorOptions) {
  const command = tool.command
  if (options.enableTables === false && (command?.type === "table" || tool.panel === "table")) return false
  if (options.format === "markdown" && (command?.type === "align" || command?.type === "direction" ||
    (command?.type === "mark" && !markdownMarks.has(command.mark)))) return false
  return true
}

function matchesChoice(tool: Choice, query: string) {
  return [tool.label, ...(tool.keywords ?? [])].some(text => text.toLowerCase().includes(query.toLowerCase()))
}

function choicesFor(items: readonly SlashItem[] | undefined): Choice[] {
  return (items ?? []).filter(item =>
    item && typeof item.id === "string" && item.id && typeof item.label === "string" &&
    item.command && ["mark", "block", "align", "direction", "hardBreak", "rule", "table", "link", "image", "insertText"].includes(item.command.type) &&
    !(item.command.type === "table" && item.command.action !== "insert")
  ).map(item => ({ id: `app:${item.id}`, label: item.label, keywords: item.keywords, command: item.command }))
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
    label: options.label ?? "Rich text editor",
    placeholder: options.placeholder ?? "Write something…",
    layout: options.layout ?? "composer",
    toolbar: options.toolbar ?? "inline",
    counts: options.counts ?? "both",
    saveState: options.saveState ?? "idle",
    readOnly: !!(options.readOnly || options.disabled),
    disabled: !!options.disabled,
    invalid: !!options.invalid,
    floatingToolbar: options.floatingToolbar !== false,
    markdownShortcuts: options.markdownShortcuts !== false,
    enableTables: options.enableTables !== false,
    enableMentions: options.enableMentions !== false,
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
  highlight: string | null
  panel: Panel | null
  choices: Choice[]
  searchStatus: string
  preview: boolean
  previewHTML: string
  uploads: Parameters<NonNullable<EditorOptions["onUploadStateChange"]>>[0]
  tools: Tool[]
}
type ToolProps = { value: string }
type ChoiceProps = { value: string; label?: string }
const flag = (value: unknown) => value ? "" : undefined

const richTextEditor = definePrimitive({
  name: "rich-text-editor",
  options: {
    format: "string", value: "value", defaultValue: "value", onValueChange: "callback",
    label: "string", labelledBy: "string", describedBy: "string", placeholder: "string", locale: "string", dir: "string",
    readOnly: "boolean", disabled: "boolean", required: "boolean", invalid: "boolean",
    layout: "string", toolbar: "string", counts: "string", saveState: "string",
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
      toolbarStop: null, floatingStop: null, floatingFocused: false, highlight: null, panel: null, choices: [], searchStatus: "",
      preview: false, previewHTML: "", uploads: [], tools: fixedTools.filter(tool => available(tool, options)),
    }
  },
  sync: (options) => ({
    ...editorSettings(options),
    tools: fixedTools.filter(tool => available(tool, options)),
    ...(options.value === undefined ? {} : { value: options.value }),
    ...(options.expanded === undefined ? {} : { expanded: options.expanded }),
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const toolbar = createRovingFocus(context, { slot: "command", key: "toolbarStop", orientation: () => "horizontal", loop: () => true })
    const floating = createRovingFocus(context, { slot: "floating-command", key: "floatingStop", orientation: () => "horizontal", loop: () => true })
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
    let request: AbortController | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let activeQuery: EditorQuery | null = null
    let starting = false
    let changing = false
    let updateQueued = false
    let dismissed = ""
    let proposedReplacement: RichTextValue | null = null
    let proposedQuery: EditorQuery | null = null
    let confirmationRevision: number | undefined
    let modalReturnsToEditor = false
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
        label: options.label ?? "Rich text editor",
        labelledBy: options.labelledBy ?? context.element("label")?.id,
        describedBy: options.describedBy ?? context.element("description")?.id,
      })
      if (store.get().readOnly && store.get().panel) close()
    }
    const close = (focus = false) => {
      if (activeQuery) dismissed = queryToken(activeQuery)
      const panel = store.get().panel
      stopSearch()
      proposedReplacement = null
      proposedQuery = null
      confirmationRevision = undefined
      store.set({ panel: null, choices: [], highlight: null, searchStatus: "" })
      if (focus && panel !== "image" && panel !== "clear") {
        const target = opener
        queueMicrotask(() => target?.isConnected ? target.focus() : editor?.focus())
      }
    }
    const showChoices = (panel: Panel, choices: Choice[], searchStatus = "") => {
      const unique = Array.from(new Map(choices.map(choice => [choice.id, choice])).values())
      store.set({ panel, choices: unique, searchStatus, highlight: unique[0]?.id ?? null })
    }
    const setPanel = (panel: Panel, event?: Event, query?: EditorQuery) => {
      const options = context.options()
      if (!editor || store.get().readOnly || store.get().view?.composing) return false
      stopSearch()
      proposedQuery = query ?? null
      confirmationRevision = panel === "clear" ? editor.read().revision : undefined
      modalReturnsToEditor = false
      menuTypeahead.reset()
      opener = event?.target instanceof HTMLElement ? event.target.closest<HTMLElement>("button") ?? undefined : undefined
      const document = editor.view.dom.ownerDocument
      const focused = document.activeElement
      if ((panel === "image" || panel === "clear") && !opener && focused instanceof HTMLElement && focused !== document.body) opener = focused
      const tools = panel === "more" ? moreTools : panel === "table" ? tableTools : panel === "insert" ? insertTools : []
      showChoices(panel, (panel === "insert" ? [...tools, ...choicesFor(options.slashCommands)] : tools).filter(tool => available(tool, options)))
      return true
    }
    const suggestion = (query: EditorQuery | null) => {
      if (queryToken(query) === queryToken(activeQuery)) return
      const options = context.options()
      stopSearch()
      const panel = store.get().panel
      if (panel && panel !== "mention" && panel !== "slash") return
      const enabled = query?.kind === "mention" ? options.enableMentions !== false && options.format !== "markdown" && !!options.searchMentions : options.enableSlashMenu !== false
      if (!query || !enabled || queryToken(query) === dismissed) {
        if (panel) close()
        return
      }
      activeQuery = query
      const kind = query.kind
      const builtins = kind === "slash" ? [...insertTools, ...choicesFor(options.slashCommands)]
        .filter(tool => available(tool, options) && matchesChoice(tool, query.query)) : []
      const search = kind === "mention" ? options.searchMentions : options.searchSlashCommands
      showChoices(kind, builtins, search ? "Searching…" : builtins.length ? "" : "No matching commands")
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
            : choicesFor(results as readonly SlashItem[]).filter(tool => available(tool, options))
          const all = [...builtins, ...entries]
          showChoices(kind, all, all.length ? "" : (kind === "mention" ? "No matching people" : "No matching commands"))
          announce(all.length ? `${all.length} ${kind === "mention" ? "people" : "commands"} available` : store.get().searchStatus)
        } catch {
          if (controller.signal.aborted || activeQuery !== query) return
          showChoices(kind, builtins, "Suggestions unavailable")
          announce("Suggestions unavailable")
        }
      }, 150)
    }
    const runTool = (id: string, event?: Event, query?: EditorQuery, choice?: Tool) => {
      const tool = choice ?? toolById.get(id)
      if (!tool || !available(tool, context.options())) return false
      if (tool.panel) return setPanel(tool.panel, event, query)
      if (!tool.command || !editor) return false
      const accepted = editor.execute(tool.command, {
        event, focus: !event || !(event instanceof MouseEvent) || event.detail !== 0 || !!store.get().panel,
        ...(query ? { replaceQuery: query, reason: "slash-command" } : {}),
      })
      if (accepted && store.get().panel) close()
      return accepted
    }
    const choose = (id: string, event?: Event) => {
      const choice = store.get().choices.find(item => item.id === id)
      if (!choice) return false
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
      if (event.key === "Escape" && state.panel) {
        close()
        return true
      }
      if (state.panel === "slash" || state.panel === "mention") {
        if (event.key === "Tab") close()
        else if (event.key === "Enter" && state.highlight) return choose(state.highlight, event)
        else if (list.keydown(event) !== undefined) return true
      }
      if (event.altKey && event.key === "F10") {
        if (floating.items().length) floating.focus()
        else toolbar.focus()
        return true
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") return setPanel("link", event)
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
        store.set({ view })
        if (view.focused && !view.composing && !store.get().readOnly) suggestion(view.query)
        else if (activeQuery) close()
      },
      onFocusChange(focused, event) {
        const target = (event as FocusEvent).relatedTarget
        if (!focused && target instanceof Node && context.element("floating-toolbar")?.contains(target)) {
          store.set({ floatingFocused: true })
        }
        context.options().onFocusChange?.(focused, event)
      },
      onKeyDown: keyboard,
      onUploadStateChange(uploads) {
        const previous = store.get().uploads
        if (uploads.some(job => job.state === "error" && !previous.some(old => old.id === job.id && old.state === "error"))) {
          announce("Image upload failed. Retry available.")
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
      if (opener && panel && !["mention", "slash"].includes(panel)) return opener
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
      if (panel === "mention" || panel === "slash") queueActiveDescendant()
      if (panel === "link" || panel === "image") {
        const form = el.querySelector("form")
        form?.setAttribute("data-agent-hidden", "")
      }
      const unplace = modal ? undefined : position(() => anchor(panel, selected), el, {
        side: selected ? "top" : "bottom", align: selected ? "center" : "start", sideOffset: 7, collisionPadding: 10,
      })
      const unlayer = panel && !modal ? bindLayer(el, {
        contains: target => !!opener?.contains(target) || ((panel === "mention" || panel === "slash") && !!editor?.view.dom.contains(target)),
        onDismiss: reason => close(reason === "escape-key"),
      }) : undefined
      if (panel && panel !== "mention" && panel !== "slash" && !modal) queueMicrotask(() => {
        if (el.isConnected) (el.querySelector<HTMLElement>("input, [autofocus]") ?? el).focus()
      })
      const submit = (event: Event) => {
        event.preventDefault()
        if (!(event.target instanceof HTMLFormElement)) return
        const form = new FormData(event.target)
        const get = (name: string) => String(form.get(name) ?? "")
        let done = false
        if (panel === "link") {
          done = editor?.execute({ type: "link", href: get("href"), text: get("text") || undefined, title: get("title") || undefined },
            { event, focus: true, replaceQuery: proposedQuery ?? undefined }) ?? false
        } else if (panel === "image") {
          const file = form.get("file")
          if (file instanceof File && file.size && editor) {
            done = editor.upload([file], { alt: get("alt"), decorative: form.has("decorative"), event, replaceQuery: proposedQuery ?? undefined })
          } else {
            done = editor?.execute({ type: "image", src: get("src"), alt: get("alt"), decorative: form.has("decorative") },
              { event, focus: true, replaceQuery: proposedQuery ?? undefined }) ?? false
          }
        }
        if (done) {
          modalReturnsToEditor = panel === "image"
          close()
        } else {
          const message = panel === "link" ? "Enter a valid link and display text or select text in the editor." : "Use a permitted image and supply alt text or mark it decorative."
          const error = el.querySelector<HTMLElement>("[data-editor-form-error]")
          if (error) error.textContent = message
          announce(message)
        }
      }
      const click = (event: MouseEvent) => {
        const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-editor-action]") : null
        const action = button?.dataset.editorAction
        if (action === "cancel") close(true)
        if (action === "unlink" || action === "removeImage") {
          if (editor?.execute({ type: action }, { event, focus: true })) {
            modalReturnsToEditor = action === "removeImage"
            close()
          }
        }
        if (action === "confirm-clear") {
          if (editor?.read().revision !== confirmationRevision) {
            announce("The draft changed. Review it before clearing.")
            close(true)
            return
          }
          const replacement = proposedReplacement
          if (replacement) {
            void editor?.setValue(replacement, { event, source: "agent", confirmed: true }).then(done => {
              if (proposedReplacement !== replacement) return
              if (done) close(true)
              else announce("The editor refused the change")
            })
          } else if (editor?.execute({ type: "clear" }, { event, focus: true })) close()
        }
      }
      const keys = (event: KeyboardEvent) => {
        if (modal) return
        if (event.key === "Escape") {
          event.preventDefault()
          close(true)
        } else if (panel === "more" || panel === "insert" || panel === "table") {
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
      el.addEventListener("submit", submit)
      el.addEventListener("click", click)
      el.addEventListener("keydown", keys)
      return () => {
        unlayer?.()
        unplace?.()
        el.removeEventListener("submit", submit)
        el.removeEventListener("click", click)
        el.removeEventListener("keydown", keys)
      }
    }
    const updateActiveDescendant = () => {
        const editable = editor?.view.dom
        const panel = store.get().panel
        if (editable) {
          const inline = panel === "mention" || panel === "slash"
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
    context.onOptions(updateOptions)
    context.onDestroy(stopSearch)
    return {
      toolbar, floating, list, bindPanel, choose, runTool, dismissPanel: close, modalFinalFocus, queueActiveDescendant,
      bindRoot(el: HTMLElement) {
        prepareAnnouncements(el.ownerDocument)
        let lastSave = store.get().saveState
        const stop = store.subscribe(() => {
          const { saveState } = store.get()
          if (saveState !== lastSave && (saveState === "error" || saveState === "saved")) announce(statusLabels[saveState])
          lastSave = saveState
        })
        return stop
      },
      mount(el: HTMLElement) {
        const options = context.options()
        starting = true
        try {
          editor = mountEditor(el, {
            ...options, ...engineCallbacks, format: options.format ?? "json", value: store.get().value,
            label: options.label ?? "Rich text editor",
            labelledBy: options.labelledBy ?? context.element("label")?.id,
            describedBy: options.describedBy ?? context.element("description")?.id,
          })
        } finally {
          starting = false
        }
        return () => {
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
          label: `${state.label} summary`, wordCount: view?.wordCount ?? 0, characterCount: view?.characterCount ?? 0,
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
      state: (state, { api }) => ({ ...state, dismissPanel: api.dismissPanel, modalFinalFocus: api.modalFinalFocus }),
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
      attrs: (state) => ({ "aria-hidden": "true", hidden: flag(!(state.view?.empty ?? true) || state.readOnly || state.preview || state.uploads.length > 0) }),
    }),
    toolbar: slot({
      role: "toolbar",
      focus: { none: "The toolbar commands own the roving stop." },
      keys: { none: "The toolbar commands route arrow keys through roving focus." },
      present: (state) => !state.readOnly && state.toolbar !== "hidden",
      state: (state) => ({ tools: state.tools.filter(tool => tool.id !== "table-tools" || state.view?.inTable) }),
      attrs: () => ({ "aria-label": "Formatting" }),
    }),
    "toolbar-group": slot({ role: "group" }),
    separator: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    command: slot<ToolProps>({
      role: "button", focus: "roving", props: { value: "key" },
      attrs: (state, part) => {
        const tool = toolById.get(part.key)
        const command = tool?.command
        const pressed = command?.type === "mark" ? state.view?.marks[command.mark] ?? false : undefined
        return {
          type: "button", "aria-label": tool?.label ?? part.key, title: tool?.label,
          "aria-pressed": pressed === undefined ? undefined : String(pressed), "data-mixed": flag(pressed === "mixed"),
          "aria-haspopup": tool?.panel ? (["link", "image", "clear"].includes(tool.panel) ? "dialog" : "menu") : undefined,
          "aria-expanded": tool?.panel ? String(state.panel === tool.panel) : undefined,
          "data-open": flag(!!tool?.panel && state.panel === tool.panel), "data-command": part.key,
          tabindex: part.api.toolbar.tabIndex(state, part),
          disabled: flag(state.disabled),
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
      present: (state) => !!(state.floatingToolbar && state.view && (state.view.focused || state.floatingFocused) && state.view.bookmark.anchor !== state.view.bookmark.head &&
        !state.panel && !state.readOnly && !state.preview && !state.view.composing),
      attrs: () => ({ "aria-label": "Selection formatting", "data-open": "" }),
      on: {
        focusout: (event, { el, store }) => {
          const target = (event as FocusEvent).relatedTarget
          if (!(target instanceof Node) || !el?.contains(target)) store.set({ floatingFocused: false })
        },
      },
      bind: (el, { api }) => api.bindPanel(el, undefined, true),
    }),
    "floating-command": slot<ToolProps>({
      role: "button", focus: "roving", props: { value: "key" },
      attrs: (state, part) => {
        const tool = toolById.get(part.key)
        const command = tool?.command
        const pressed = command?.type === "mark" ? state.view?.marks[command.mark] ?? false : undefined
        return {
          type: "button", "aria-label": tool?.label, title: tool?.label,
          "aria-pressed": pressed === undefined ? undefined : String(pressed), "data-mixed": flag(pressed === "mixed"),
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
      role: state => state.panel === "slash" ? "listbox" : "menu",
      roles: ["listbox", "menu"],
      focus: "active-descendant",
      keys: { none: "Inline navigation comes from the editor. The mounted explicit menu delegates navigation to the list behavior." },
      present: (state) => state.panel === "slash" || state.panel === "more" || state.panel === "insert",
      state: (state) => ({ choices: state.choices, searchStatus: state.searchStatus, panel: state.panel }),
      attrs: (state, part) => ({
        id: `${part.id}-slash`,
        tabindex: state.panel === "slash" ? undefined : "-1", "aria-label": panelLabels[state.panel ?? "slash"],
        "aria-activedescendant": state.panel === "slash" ? undefined : part.api.list.activeId(state), "data-open": "",
      }),
      bind: (el, { api, store }) => api.bindPanel(el, store.get().panel ?? "slash"),
    }),
    "slash-item": slot<ChoiceProps>({
      role: state => state.panel === "slash" ? "option" : "menuitem",
      roles: ["option", "menuitem"],
      focus: "active-descendant",
      props: { value: "key", label: "string" },
      attrs: (state, part) => ({
        ...part.api.list.attrs(state, part),
        "aria-selected": state.panel === "slash" ? String(state.highlight === part.key) : undefined,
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
      attrs: (_state, part) => ({ id: `${part.id}-mention`, "aria-label": "People", "data-open": "" }),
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
      attrs: (state, part) => ({ id: `${part.id}-table`, tabindex: "-1", "aria-label": panelLabels.table, "aria-activedescendant": part.api.list.activeId(state), "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "table"),
    }),
    "link-popover": slot({
      role: "dialog",
      present: (state) => state.panel === "link",
      state: (state) => ({ link: state.view?.link }),
      attrs: () => ({ tabindex: "-1", "aria-label": panelLabels.link, "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "link"),
    }),
    "image-dialog": slot({
      present: (state) => state.panel === "image",
      state: (state) => ({ image: state.view?.image }),
      attrs: () => ({ "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "image"),
    }),
    "clear-dialog": slot({
      present: (state) => state.panel === "clear",
      attrs: () => ({ "data-open": "" }),
      bind: (el, { api }) => api.bindPanel(el, "clear"),
    }),
    "upload-status": slot({
      role: "group",
      state: (state) => ({ uploads: state.uploads }),
      attrs: () => ({ "aria-label": "Image uploads" }),
      bind: (el, { api }) => {
        const onSubmit = (event: Event) => {
          if (!(event.target instanceof HTMLFormElement)) return
          event.preventDefault()
          const form = new FormData(event.target)
          api.uploadAction(String(form.get("id")), "complete", String(form.get("alt") ?? ""), form.has("decorative"))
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
      state: (state, { api }) => ({ text: statusLabels[state.saveState], ...api.summary() }),
      attrs: (state) => ({ "data-save-state": state.saveState }),
    }),
    count: slot({
      state: (state) => ({
        words: state.view?.wordCount ?? 0, characters: state.view?.characterCount ?? 0, counts: state.counts,
      }),
      attrs: () => ({ "aria-live": "off", dir: "auto" }),
    }),
    preview: slot({
      role: "region",
      present: (state) => state.preview,
      state: (state) => ({ html: state.previewHTML }),
      attrs: () => ({ "aria-label": "Document preview" }),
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
  type RichTextEditorOptions, type RichTextEditorSummaryOptions, type Tool, type Choice,
  type MentionItem, type SlashItem, type SearchContext, type EditorBookmark, type EditorCommand,
  type ChangeReason, type DocumentV1, type RichTextValue,
}
