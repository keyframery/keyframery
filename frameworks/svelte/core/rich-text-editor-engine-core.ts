import { isComposing } from "@ui-sdk/core"
import { tokenize } from "$lib/components/keyframery/core/code-block-core"
import { baseKeymap, chainCommands, createParagraphNear, liftEmptyBlock, newlineInCode, selectAll, splitBlock } from "prosemirror-commands"
import { closeHistory, history, redoDepth, undoDepth } from "prosemirror-history"
import { inputRules, undoInputRule } from "prosemirror-inputrules"
import { keydownHandler } from "prosemirror-keymap"
import type { Node as PMNode } from "prosemirror-model"
import { splitListItem } from "prosemirror-schema-list"
import { EditorState, Plugin, Selection, TextSelection, type Transaction, type Command } from "prosemirror-state"
import { goToNextCell, isInTable, tableEditing } from "prosemirror-tables"
import { Decoration, DecorationSet, EditorView, type NodeViewConstructor } from "prosemirror-view"
import {
  editorInputRules, emptyDocument, ensureStructuralIds, indentList, outdentList,
  resolveCommand, selectionImage, selectionLink, selectionMarks, type EditorCommand, type MarkState,
} from "$lib/components/keyframery/core/rich-text-editor-commands-core"
import {
  cleanHTML, documentCounts, documentExcerpt, editorSchema, highlightLanguage, readHTML, readJSON, writeHTML, writeJSON,
  maxDocumentLength,
  type Direction, type DocumentV1, type EditorPolicies, type Mark, type RichTextValue,
} from "$lib/components/keyframery/core/rich-text-editor-model-core"
import {
  createUploads, type ImageUploadState, type UploadImage, type UploadOptions as ImageUploadOptions,
} from "$lib/components/keyframery/core/rich-text-editor-uploads-core"

export type { EditorCommand, MarkState, ImageUploadState, UploadImage }

export type ChangeReason =
  | "input" | "composition-commit" | "format" | "input-rule" | "paste" | "drop"
  | "insert-link" | "insert-image" | "upload-complete" | "insert-mention"
  | "slash-command" | "table-command" | "undo" | "redo" | "set-content" | "clear"

export type EditorValue = DocumentV1 | string
export type EditorBookmark = { anchor: number; head: number; revision: number }
export type EditorTarget = "start" | "end" | EditorBookmark
export type EditorQuery = { kind: "mention" | "slash"; query: string; from: number; to: number; revision: number }
export type UploadOptions = ImageUploadOptions & { replaceQuery?: EditorQuery }
export type ImportWarning = { format: RichTextValue["format"]; loss: string }
export type ExecutionOptions = {
  reason?: ChangeReason
  event?: Event
  focus?: boolean
  target?: EditorTarget
  source?: "agent"
  confirmed?: boolean
  replaceQuery?: EditorQuery
}
export type EditorViewState = {
  ready: boolean
  empty: boolean
  composing: boolean
  focused: boolean
  revision: number
  bookmark: EditorBookmark
  marks: Partial<Record<Mark["type"], MarkState>>
  activeMarks: Mark["type"][]
  wordCount: number
  characterCount: number
  excerpt?: string
  query: EditorQuery | null
  inTable: boolean
  link: { href: string; title?: string } | null
  image: { src: string; alt: string; title?: string } | null
  canUndo: boolean
  canRedo: boolean
}

export type EditorOptions = EditorPolicies & {
  format: RichTextValue["format"]
  value?: EditorValue
  readOnly?: boolean
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  placeholder?: string
  label?: string
  labelledBy?: string
  describedBy?: string
  dir?: Direction
  locale?: string
  spellCheck?: boolean
  autoCorrect?: string
  autoCapitalize?: string
  markdownShortcuts?: boolean
  enableTables?: boolean
  enableMentions?: boolean
  enableSlashMenu?: boolean
  agentExcerpt?: boolean
  uploadImage?: UploadImage
  maxImageBytes?: number
  onChange(value: EditorValue, reason: ChangeReason, event?: Event, source?: "agent"): boolean
  onState(state: EditorViewState): void
  onFocusChange?(focused: boolean, event: Event): void
  onSelectionChange?(bookmark: EditorBookmark): void
  onUploadStateChange?(uploads: ImageUploadState[]): void
  onImportWarning?(warning: ImportWarning): void
  onKeyDown?(event: KeyboardEvent): boolean
}

export type EditorController = {
  view: EditorView
  execute(command: EditorCommand, options?: ExecutionOptions): boolean
  setValue(value: RichTextValue, options?: ExecutionOptions & { requestApproval?: () => boolean }): Promise<boolean>
  update(options: EditorOptions): void
  read(): EditorViewState
  readDocument(): PMNode
  focus(): void
  destroy(): void
  upload(files: readonly File[], options?: UploadOptions): boolean
  completeUpload(id: string, alt: string, decorative?: boolean): void
  retryUpload(id: string): void
  removeUpload(id: string): void
}

type Change = Pick<ExecutionOptions, "event" | "source"> & { reason: ChangeReason }
const changeMeta = "rich-text-editor-change"
const empty = () => editorSchema.topNodeType.createAndFill()!

export function editorQuery(state: EditorState, revision: number): EditorQuery | null {
  const { empty, $head } = state.selection
  if (!empty || !$head.parent.isTextblock || $head.parent.type.spec.code) return null
  if (editorSchema.marks.link.isInSet($head.marks()) || editorSchema.marks.code.isInSet($head.marks())) return null
  const before = $head.parent.textBetween(Math.max(0, $head.parentOffset - 82), $head.parentOffset, "", "\ufffc")
  const match = /(?:^|\s)([@/])([^\s@/\ufffc]{0,80})$/u.exec(before)
  if (!match || ($head.parentOffset > 82 && match.index === 0 && before[0] === match[1])) return null
  const query = match[2] ?? ""
  return {
    kind: match[1] === "@" ? "mention" : "slash",
    query, from: $head.pos - query.length - 1, to: $head.pos, revision,
  }
}

function sameQuery(actual: EditorQuery | null, requested: EditorQuery) {
  return actual?.kind === requested.kind && actual.query === requested.query &&
    actual.revision === requested.revision && actual.from === requested.from && actual.to === requested.to
}

function selectionFor(state: EditorState, target: EditorTarget, revision: number): Selection | null {
  if (target === "start") return Selection.atStart(state.doc)
  if (target === "end") return Selection.atEnd(state.doc)
  if (!target || typeof target !== "object" || target.revision !== revision) return null
  const { anchor, head } = target
  if (!Number.isInteger(anchor) || !Number.isInteger(head) || anchor !== state.selection.anchor || head !== state.selection.head) return null
  return state.selection
}

function commandReason(command: EditorCommand): ChangeReason {
  switch (command.type) {
    case "link": case "unlink": return "insert-link"
    case "image": case "removeImage": return "insert-image"
    case "mention": return "insert-mention"
    case "table": return "table-command"
    case "clear": case "undo": case "redo": return command.type
    case "insertText": return "input"
    default: return "format"
  }
}

function editorAttributes(options: EditorOptions, ready: boolean): Record<string, string> {
  const readonly = Boolean(options.readOnly || options.disabled || !ready)
  const attrs: Record<string, string> = {
    "data-slot": readonly ? "rich-text-editor-document" : "rich-text-editor-editable",
    "data-agent-hidden": "",
    "data-agent-secret": "",
    role: readonly ? "document" : "textbox",
    spellcheck: String(options.spellCheck ?? true),
    autocorrect: options.autoCorrect ?? "on",
    autocapitalize: options.autoCapitalize ?? "sentences",
    tabindex: options.disabled ? "-1" : "0",
  }
  if (options.labelledBy) attrs["aria-labelledby"] = options.labelledBy
  else attrs["aria-label"] = options.label ?? "Rich text editor"
  if (options.describedBy) attrs["aria-describedby"] = options.describedBy
  if (options.dir) attrs.dir = options.dir
  if (options.locale) attrs.lang = options.locale
  if (options.disabled) attrs["aria-disabled"] = "true"
  if (!ready) attrs["aria-busy"] = "true"
  if (options.invalid) attrs["aria-invalid"] = "true"
  if (!readonly) {
    attrs["aria-multiline"] = "true"
    attrs["aria-placeholder"] = options.placeholder ?? "Write something…"
    if (options.required) attrs["aria-required"] = "true"
  }
  return attrs
}

export function mountEditor(host: HTMLElement, initial: EditorOptions): EditorController {
  const owner = host.ownerDocument
  let options = initial
  const format = initial.format
  const isMarkdown = format === "markdown"
  let markdown: typeof import("$lib/components/keyframery/core/rich-text-editor-markdown-core") | undefined
  let markdownPromise: Promise<typeof import("$lib/components/keyframery/core/rich-text-editor-markdown-core")> | undefined
  let ready = !isMarkdown
  let destroyed = false
  let focused = false
  let revision = 0
  let composing = false
  let compositionBase: EditorState | undefined
  let compositionSteps: Transaction[] = []
  let compositionTimer: ReturnType<typeof setTimeout> | undefined
  let compositionEvent: Event | undefined
  let nativeEvent: Event | undefined
  let accepted: EditorValue | undefined
  let external = initial.value
  let deferredExternal = false
  let accepting = false
  let bypassTab = false
  let last: EditorViewState | undefined
  let previousBookmark: EditorBookmark | undefined
  let cachedCounts: { node: PMNode; locale?: string; value: ReturnType<typeof documentCounts> } | undefined
  const canRun = () => ready && !destroyed && !options.readOnly && !options.disabled
  let view: EditorView

  const warning = (format: RichTextValue["format"], loss: string) => options.onImportWarning?.({ format, loss })
  function encode(doc: PMNode): EditorValue {
    if (format === "json") return writeJSON(doc)
    if (format === "html") return writeHTML(doc)
    const result = markdown!.writeMarkdown(doc)
    for (const loss of result.losses) warning("markdown", loss)
    return result.content
  }
  function decode(format: RichTextValue["format"], value: unknown): PMNode {
    if (value === undefined) return empty()
    if (format === "json") return readJSON(value, options)
    if (typeof value !== "string") throw new Error("Invalid rich-text value")
    return format === "html" ? readHTML(value, owner, options) : markdown!.readMarkdown(value, options)
  }
  function decodeInitial(value: EditorValue | undefined) {
    try {
      return decode(format, value)
    } catch {
      warning(format, "invalid-value")
      return empty()
    }
  }
  function loadMarkdown() {
    markdownPromise ??= import("$lib/components/keyframery/core/rich-text-editor-markdown-core").then((codec) => {
      markdown = codec
      return codec
    }).catch((error: unknown) => {
      markdownPromise = undefined
      throw error
    })
    return markdownPromise
  }

  function rememberEvent(event: Event) {
    nativeEvent = event
    setTimeout(() => { if (nativeEvent === event) nativeEvent = undefined })
    return false
  }

  function read(): EditorViewState {
    const { state } = view
    const { anchor, head } = state.selection
    const bookmark = { anchor, head, revision }
    if (cachedCounts?.node !== state.doc || cachedCounts.locale !== options.locale) {
      cachedCounts = { node: state.doc, locale: options.locale, value: documentCounts(state.doc, options.locale) }
    }
    const marks = selectionMarks(state)
    let query = ready && focused && canRun() && !composing && !view.composing ? editorQuery(state, revision) : null
    if (query?.kind === "mention" && (options.enableMentions === false || isMarkdown)) query = null
    if (query?.kind === "slash" && options.enableSlashMenu === false) query = null
    return {
      ready, empty: emptyDocument(state.doc), composing: composing || view.composing, focused, revision, bookmark,
      marks, activeMarks: (Object.keys(marks) as Mark["type"][]).filter((mark) => marks[mark] === true),
      ...cachedCounts.value,
      excerpt: options.agentExcerpt ? documentExcerpt(state.doc, options.locale) : undefined,
      query, inTable: isInTable(state), link: selectionLink(state), image: selectionImage(state),
      canUndo: undoDepth(state) > 0, canRedo: redoDepth(state) > 0,
    }
  }
  function publish() {
    if (destroyed) return
    const state = read()
    if (!previousBookmark || state.bookmark.anchor !== previousBookmark.anchor || state.bookmark.head !== previousBookmark.head || state.bookmark.revision !== previousBookmark.revision) {
      previousBookmark = state.bookmark
      options.onSelectionChange?.(state.bookmark)
    }
    if (JSON.stringify(state) !== JSON.stringify(last)) {
      last = state
      options.onState(state)
    }
  }
  function reconcileExternal() {
    if (accepting || composing || view.composing || !ready || destroyed) {
      deferredExternal = true
      return
    }
    deferredExternal = false
    if (external === undefined || external === accepted) return
    let next: PMNode
    try {
      next = decode(format, external)
    } catch {
      warning(format, "invalid-value")
      return
    }
    const doc = view.state.doc
    // HTML round-trips retained structural IDs. Markdown has no IDs, so compare its canonical text.
    const equivalent = next.eq(doc) || (isMarkdown && markdown!.writeMarkdown(next).content === markdown!.writeMarkdown(doc).content)
    if (equivalent) return
    revision++
    uploads.clear()
    view.updateState(createState(next))
    accepted = external
    publish()
  }
  function accept(state: EditorState, next: EditorState, steps: readonly Transaction[], change: Change) {
    const changed = !state.doc.eq(next.doc)
    if (changed) {
      if (next.doc.content.size > maxDocumentLength || !canRun()) {
        view.updateState(state)
        return false
      }
      accepting = true
      let value: EditorValue
      let allowed = false
      try {
        value = encode(next.doc)
        allowed = options.onChange(value, change.reason, change.event, change.source)
      } finally {
        accepting = false
        if (!allowed) view.updateState(state)
      }
      if (!allowed) {
        if (deferredExternal) queueMicrotask(reconcileExternal)
        publish()
        return false
      }
      accepted = value!
      revision++
    }
    const removedUploads = changed && uploads.map(steps)
    view.updateState(next)
    if (removedUploads) uploads.publish()
    publish()
    if (deferredExternal) queueMicrotask(reconcileExternal)
    return true
  }

  let lastDispatch = false
  function deliver(tr: Transaction) {
    const current = view.state
    // Appending ID fixes as another document change would clear the input-rule undo record.
    if (tr.docChanged && tr.getMeta(typingRules)) ensureStructuralIds(tr)
    let result = current.applyTransaction(tr)
    if (tr.docChanged && (tr.getMeta(changeMeta)?.reason === "paste" || tr.getMeta("uiEvent") === "paste" || tr.getMeta("uiEvent") === "drop")) {
      const close = closeHistory(result.state.tr)
      result = { state: result.state.apply(close), transactions: [...result.transactions, close] }
    }
    const next = result.state
    const explicit = tr.getMeta(changeMeta) as Change | undefined
    if (composing || view.composing) {
      compositionBase ??= current
      compositionSteps.push(...result.transactions)
      view.updateState(next)
      lastDispatch = true
      return
    }
    const inputReason = tr.getMeta(typingRules) ? "input-rule" : tr.getMeta("uiEvent") as string | undefined
    const reason = inputReason === "paste" || inputReason === "drop" || inputReason === "input-rule" ? inputReason : "input"
    lastDispatch = accept(current, next, result.transactions, explicit ?? { reason, event: nativeEvent })
  }

  function finishComposition() {
    if (destroyed) return
    if (view.composing) {
      compositionTimer = setTimeout(finishComposition, 16)
      return
    }
    composing = false
    const base = compositionBase
    compositionBase = undefined
    const steps = compositionSteps
    compositionSteps = []
    if (base) accept(base, view.state, steps, { reason: "composition-commit", event: compositionEvent })
    else publish()
    compositionEvent = undefined
    if (deferredExternal) reconcileExternal()
  }

  function applyCommand(command: Command, execution: ExecutionOptions, reason: ChangeReason) {
    if (!canRun() || composing || view.composing) return false
    const current = view.state
    const change: Change = { reason, event: execution.event, source: execution.source }
    let selection: Selection | null = null
    if (execution.replaceQuery) {
      const requested = execution.replaceQuery
      if (!sameQuery(editorQuery(current, revision), requested)) return false
      selection = TextSelection.create(current.doc, requested.from, requested.to)
    } else if (execution.target) {
      selection = selectionFor(current, execution.target, revision)
      if (!selection) return false
    }
    let target = selection && !current.selection.eq(selection) ? current.tr.setSelection(selection) : null
    if (execution.source && (execution.target === "start" || execution.target === "end") && selection && !(selection instanceof TextSelection)
      && (reason === "input" || reason === "insert-link")) {
      const position = execution.target === "start" ? 0 : current.doc.content.size
      target = current.tr.insert(position, editorSchema.nodes.paragraph.create())
      target.setSelection(TextSelection.create(target.doc, position + 1))
    }
    const staged = target ? current.apply(target) : current
    lastDispatch = false
    const supported = command(staged, (next) => {
      if (target) {
        for (const step of next.steps) target.step(step)
        target.setSelection(execution.source && target.docChanged
          ? current.selection.map(target.doc, target.mapping)
          : Selection.fromJSON(target.doc, next.selection.toJSON()))
        if (next.storedMarksSet) target.setStoredMarks(next.storedMarks)
      }
      const tr = target ?? next
      // Keep the native selection in place for app or agent commands.
      if (execution.focus || (!execution.source && next.scrolledIntoView)) tr.scrollIntoView()
      tr.setMeta(changeMeta, change)
      if (tr.docChanged && reason !== "undo" && reason !== "redo" && reason !== "input-rule") closeHistory(tr)
      view.dispatch(tr)
    }, view)
    if (!supported || !lastDispatch) return false
    if (execution.focus && !execution.source) view.focus()
    return true
  }

  function execute(command: EditorCommand, execution: ExecutionOptions = {}) {
    if (!command || typeof command !== "object" || !canRun() || composing || view.composing) return false
    if (command.type === "table" && options.enableTables === false) return false
    if (command.type === "mention" && options.enableMentions === false) return false
    if (isMarkdown && (command.type === "align" || command.type === "direction" || command.type === "mention"
      || (command.type === "mark" && !["bold", "italic", "strike", "code"].includes(command.mark)))) {
      warning("markdown", "unsupported-command")
      return false
    }
    if (command.type === "undo" && uploads.cancelLast(undoDepth(view.state))) return true
    if (command.type === "undo" && undoInputRule(view.state, (tr) => {
      tr.setMeta(changeMeta, { reason: "undo", event: execution.event } satisfies Change)
      view.dispatch(tr)
    }, view)) return lastDispatch
    const action = resolveCommand(command, options, execution.source === "agent")
    const target = execution.target ?? (execution.source === "agent"
      && (command.type === "insertText" || command.type === "link" && command.text !== undefined) ? "end" : undefined)
    if (execution.source && target && typeof target === "object"
        && target.anchor !== target.head && (command.type === "insertText" || command.type === "link" && command.text !== undefined)) return false
    return action ? applyCommand(action, { ...execution, target }, execution.reason ?? commandReason(command)) : false
  }

  const uploads = createUploads(host, {
    options: () => options,
    enabled: canRun,
    insert: (job, result) => applyCommand((state, dispatch) => {
      const node = editorSchema.nodes.image.create({ id: job.id, src: result.src, alt: job.alt, title: result.title?.slice(0, 500) ?? null })
      const tr = state.tr
      if (job.replacement) {
        const { from, to, text } = job.replacement
        if (from >= to || state.doc.textBetween(from, to) !== text) return false
        tr.replaceRangeWith(from, to, node)
      } else tr.insert(job.position, node)
      if (!tr.docChanged) return false
      dispatch?.(tr)
      return true
    }, { event: job.event }, "upload-complete"),
    show: (states) => {
      if (!destroyed) {
        view?.setProps({})
        options.onUploadStateChange?.(states)
      }
    },
  })

  const typingRules = inputRules({ rules: editorInputRules })
  const nativeTextInput = typingRules.props.handleTextInput
  typingRules.props.handleTextInput = (...args) => {
    const { state, composing: nativeComposing } = args[0]
    if (!canRun() || options.markdownShortcuts === false || composing || nativeComposing
      || editorSchema.marks.code.isInSet(state.storedMarks ?? state.selection.$from.marks())) return false
    return nativeTextInput?.call(typingRules, ...args)
  }
  // ProseMirror's default input rule plugin retries after compositionend. Suspend rules for the entire IME edit.
  typingRules.props.handleDOMEvents = {}

  const schemaIds = new Plugin({
    appendTransaction: (changes, _old, next) => {
      if (!changes.some((tr) => tr.docChanged)) return null
      const tr = ensureStructuralIds(next.tr)
      return tr.docChanged ? tr : null
    },
  })
  const fenceOnEnter: Command = (state, dispatch) => {
    const { empty, $head } = state.selection
    if (options.markdownShortcuts === false || !empty || $head.parent.type !== editorSchema.nodes.paragraph
      || $head.parentOffset !== $head.parent.content.size) return false
    const match = /^```([A-Za-z0-9_+-]{1,30})?$/.exec($head.parent.textContent)
    if (!match) return false
    const tr = closeHistory(state.tr.delete($head.start(), $head.pos).setBlockType($head.start(), $head.start(),
      editorSchema.nodes.code_block, { language: match[1] ?? null }))
    tr.setMeta(typingRules, { transform: tr, from: $head.pos, to: $head.pos, text: "" })
    dispatch?.(tr)
    return true
  }
  const basicKeys = keydownHandler({
    ...baseKeymap,
    "Enter": chainCommands(fenceOnEnter, newlineInCode, splitListItem(editorSchema.nodes.list_item, { id: null, checked: null }),
      createParagraphNear, liftEmptyBlock, splitBlock),
    "Mod-a": selectAll,
  })
  function shortcut(command: EditorCommand) {
    return () => {
      execute(command, { event: nativeEvent })
      return true
    }
  }
  const formatKeys = keydownHandler({
    "Mod-b": shortcut({ type: "mark", mark: "bold" }),
    "Mod-i": shortcut({ type: "mark", mark: "italic" }),
    "Mod-u": shortcut({ type: "mark", mark: "underline" }),
    "Mod-Shift-x": shortcut({ type: "mark", mark: "strike" }),
    "Mod-e": shortcut({ type: "mark", mark: "code" }),
    "Mod-z": shortcut({ type: "undo" }),
    "Mod-Shift-z": shortcut({ type: "redo" }),
    "Ctrl-y": shortcut({ type: "redo" }),
    "Shift-Enter": shortcut({ type: "hardBreak" }),
    "Backspace": () => undoInputRule(view.state, (tr) => {
      tr.setMeta(changeMeta, { reason: "undo", event: nativeEvent } satisfies Change)
      view.dispatch(tr)
    }, view),
  })

  const taskItem: NodeViewConstructor = (node, _view, getPos) => {
    const dom = owner.createElement("li")
    dom.dataset.rteId = node.attrs.id ?? ""
    if (node.attrs.checked == null) return {
      dom, contentDOM: dom,
      update(next) {
        if (next.type !== node.type || next.attrs.checked != null) return false
        dom.dataset.rteId = next.attrs.id ?? ""
        return true
      },
    }
    const contentDOM = owner.createElement("div")
    const checkbox = owner.createElement("input")
    checkbox.type = "checkbox"
    checkbox.contentEditable = "false"
    checkbox.dataset.taskControl = ""
    function paint(state: PMNode) {
      dom.dataset.rteId = state.attrs.id ?? ""
      dom.dataset.rteChecked = String(state.attrs.checked)
      checkbox.checked = state.attrs.checked
      checkbox.disabled = !canRun()
      checkbox.setAttribute("aria-label", state.firstChild?.textContent.trim() || "Task")
    }
    dom.dataset.slot = "rich-text-editor-task-item"
    paint(node)
    function toggle(event: Event) {
      const pos = getPos()
      if (pos === undefined) return
      const previous = view.state.doc.nodeAt(pos)
      if (!previous || !canRun() || composing || view.composing) {
        if (previous) paint(previous)
        return
      }
      const tr = closeHistory(view.state.tr.setNodeMarkup(pos, null, { ...previous.attrs, checked: checkbox.checked }))
      tr.setMeta(changeMeta, { reason: "format", event } satisfies Change)
      view.dispatch(tr)
      if (!lastDispatch) paint(previous)
    }
    checkbox.addEventListener("change", toggle)
    dom.append(checkbox, contentDOM)
    return {
      dom, contentDOM,
      stopEvent: (event) => event.target === checkbox && !(event instanceof KeyboardEvent && event.type === "keydown" &&
        (event.metaKey || event.ctrlKey) && /^[zy]$/i.test(event.key)),
      ignoreMutation: (mutation) => mutation.type !== "selection" && !contentDOM.contains(mutation.target),
      update(next) {
        if (next.type !== node.type || next.attrs.checked == null) return false
        paint(next)
        return true
      },
      destroy: () => checkbox.removeEventListener("change", toggle),
    }
  }

  const highlightCache = new WeakMap<PMNode, ReturnType<typeof tokenize>>()
  function highlights(state: EditorState) {
    const decorations: Decoration[] = []
    state.doc.descendants((node, pos) => {
      if (node.type !== editorSchema.nodes.code_block) return
      const language = highlightLanguage(node.attrs.language)
      if (!language) return
      const lines = highlightCache.get(node) ?? tokenize(node.textContent, language)
      highlightCache.set(node, lines)
      let from = pos + 1
      for (const line of lines) {
        for (const { text, kind } of line) {
          const to = from + text.length
          if (kind && to > from) decorations.push(Decoration.inline(from, to, { "data-code-token": kind }))
          from = to
        }
        from++
      }
      return false
    })
    return decorations
  }

  const plugins = [typingRules, history({ depth: 100, newGroupDelay: 500 }), tableEditing(), schemaIds]
  const createState = (doc: PMNode) => EditorState.create({ doc, schema: editorSchema, plugins })
  view = new EditorView(host, {
    state: createState(ready ? decodeInitial(initial.value) : empty()),
    attributes: () => editorAttributes(options, ready),
    editable: canRun,
    nodeViews: { list_item: taskItem },
    decorations: (state) => DecorationSet.create(state.doc, highlights(state)).add(state.doc, uploads.decorations(state).find()),
    dispatchTransaction: deliver,
    handleDOMEvents: {
      compositionstart: (_view, event) => {
        clearTimeout(compositionTimer)
        if (!composing) {
          composing = true
          compositionBase = view.state
          compositionSteps = []
        }
        rememberEvent(event)
        publish()
        return false
      },
      compositionend: (_view, event) => {
        compositionEvent = event
        rememberEvent(event)
        clearTimeout(compositionTimer)
        compositionTimer = setTimeout(finishComposition)
        return false
      },
      beforeinput: (_view, event) => rememberEvent(event),
      input: (_view, event) => rememberEvent(event),
      focus: (_view, event) => {
        focused = true
        options.onFocusChange?.(true, event)
        publish()
        return false
      },
      blur: (_view, event) => {
        focused = false
        const notify = () => {
          if (destroyed || focused || !view.dom.isConnected) return
          options.onFocusChange?.(false, event)
          publish()
        }
        // Removing the focused editor also fires blur, before adapter teardown has finished.
        if (event.relatedTarget) notify()
        else queueMicrotask(notify)
        return false
      },
      paste: (_view, event) => rememberEvent(event),
      drop: (_view, event) => rememberEvent(event),
    },
    handleKeyDown: (editor, event) => {
      if (isComposing(event) || composing || editor.composing || !canRun()) return false
      rememberEvent(event)
      if (options.onKeyDown?.(event)) return true
      if (event.key === "Escape") bypassTab = true
      else if (event.key === "Tab") {
        if (bypassTab) {
          bypassTab = false
          return false
        }
        if (isInTable(editor.state)) return applyCommand(goToNextCell(event.shiftKey ? -1 : 1), { event }, "table-command")
        return applyCommand(event.shiftKey ? outdentList : indentList, { event }, "format")
      } else bypassTab = false
      return formatKeys(editor, event) || basicKeys(editor, event)
    },
    transformPastedHTML: (html) => {
      try {
        return cleanHTML(html, owner, options, true).innerHTML
      } catch {
        warning("html", "invalid-paste")
        return ""
      }
    },
    transformPastedText: (text) => {
      if (text.length <= maxDocumentLength) return text
      warning("html", "invalid-paste")
      return ""
    },
    handlePaste: (editor, event, slice) => {
      if (!canRun()) return true
      const files = Array.from(event.clipboardData?.files ?? [])
      const { $from, empty } = editor.state.selection
      const from = $from.parent
      const pastedDir = slice.content.firstChild?.attrs.dir
      const useDirection = empty && from.type === editorSchema.nodes.paragraph && !from.content.size && pastedDir
      if ((!files.length || !options.uploadImage) && !useDirection) return false
      if (slice.size) {
        const tr = editor.state.tr
        if (useDirection) tr.setNodeMarkup($from.before(), null, { ...from.attrs, dir: pastedDir })
        tr.replaceSelection(slice).setMeta(changeMeta, { reason: "paste", event } satisfies Change)
        editor.dispatch(closeHistory(tr).scrollIntoView())
        if (!lastDispatch) return true
      }
      if (files.length) upload(files, { event, reason: "paste" })
      return true
    },
    handleDrop: (editor, event, _slice, moved) => {
      if (!canRun()) return true
      const files = Array.from(event.dataTransfer?.files ?? [])
      if (moved || !files.length) return false
      const at = editor.posAtCoords({ left: event.clientX, top: event.clientY })
      if (at) upload(files, { position: at.pos, event, reason: "drop" })
      return true
    },
  })

  function upload(files: readonly File[], input: UploadOptions = {}) {
    if (!canRun() || composing || view.composing) return false
    const query = input.replaceQuery
    if (query && !sameQuery(editorQuery(view.state, revision), query)) return false
    const position = input.position ?? query?.to ?? view.state.selection.to
    if (!Number.isInteger(position) || position < 0 || position > view.state.doc.content.size) return false
    const replacement = query && { from: query.from, to: query.to, text: view.state.doc.textBetween(query.from, query.to) }
    const added = uploads.add(files, position, undoDepth(view.state), input, replacement)
    if (added) view.dispatch(closeHistory(view.state.tr))
    return added
  }

  let attributesSignature = JSON.stringify(editorAttributes(initial, ready))
  function update(next: EditorOptions) {
    if (destroyed) return
    const old = options
    options = { ...next, format }
    const attrs = JSON.stringify(editorAttributes(options, ready))
    if (attrs !== attributesSignature) {
      attributesSignature = attrs
      view.setProps({})
      for (const checkbox of view.dom.querySelectorAll<HTMLInputElement>("input[data-task-control]")) checkbox.disabled = !canRun()
    }
    if ((options.readOnly || options.disabled || !options.uploadImage) && (old.readOnly !== options.readOnly || old.disabled !== options.disabled || old.uploadImage !== options.uploadImage)) uploads.clear()
    if (external !== options.value || old.linkPolicy !== options.linkPolicy || old.imagePolicy !== options.imagePolicy) {
      external = options.value
      reconcileExternal()
    }
    if (old.locale !== options.locale || old.enableMentions !== options.enableMentions || old.enableSlashMenu !== options.enableSlashMenu
      || old.agentExcerpt !== options.agentExcerpt || old.readOnly !== options.readOnly || old.disabled !== options.disabled) publish()
  }

  if (isMarkdown) {
    void loadMarkdown().then(() => {
      if (destroyed) return
      ready = true
      deferredExternal = false
      view.updateState(createState(decodeInitial(external)))
      view.setProps({})
      publish()
    }, () => {
      if (!destroyed) warning("markdown", "codec-load-failed")
    })
  } else accepted = external
  queueMicrotask(publish)

  return {
    view,
    execute,
    async setValue(value, execution = {}) {
      if (!canRun() || composing || view.composing || !value || typeof value !== "object") return false
      const before = revision
      let doc: PMNode
      if (!["markdown", "html", "json"].includes(value.format) || value.content === undefined) return false
      try {
        if (value.format === "markdown" && !markdown) await loadMarkdown()
        if (before !== revision || !canRun() || composing || view.composing) return false
        doc = decode(value.format, value.content)
      } catch {
        warning(value.format, "invalid-value")
        return false
      }
      if (view.state.doc.eq(doc)) return true
      if (execution.source && !execution.confirmed && !emptyDocument(view.state.doc)) return execution.requestApproval?.() ?? false
      const result = applyCommand((state, dispatch) => {
        const tr = state.tr.replaceWith(0, state.doc.content.size, doc.content)
        tr.setSelection(Selection.atStart(tr.doc))
        dispatch?.(tr)
        return true
      }, execution, execution.reason ?? "set-content")
      if (result) uploads.clear()
      return result
    },
    update,
    read,
    readDocument: () => view.state.doc,
    focus: () => { if (!options.disabled) view.focus() },
    destroy() {
      destroyed = true
      clearTimeout(compositionTimer)
      uploads.clear()
      view.destroy()
    },
    upload,
    completeUpload: uploads.complete,
    retryUpload: uploads.retry,
    removeUpload: uploads.remove,
  }
}
