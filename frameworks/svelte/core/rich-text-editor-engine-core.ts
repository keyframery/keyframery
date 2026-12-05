import { Editor, Extension, type Extensions } from "@tiptap/core"
import type { StarterKitOptions } from "@tiptap/starter-kit"
import { isComposing } from "@ui-sdk/core"
import { closeHistory, redoDepth, undoDepth } from "@tiptap/pm/history"
import { Slice, type Node as PMNode } from "@tiptap/pm/model"
import { EditorState, Plugin, Selection, TextSelection, type Transaction } from "@tiptap/pm/state"
import { Decoration, DecorationSet, type DirectEditorProps, type EditorView } from "@tiptap/pm/view"
import {
  assignStructuralIds, emptyDocument, moveBlock, runEditorCommand, selectionImage, selectionLink, selectionMarks,
  type EditorCommand, type MarkState,
} from "$lib/components/keyframery/core/rich-text-editor-commands-core"
import { editorExtensions, type EditorFeatures } from "$lib/components/keyframery/core/rich-text-editor-extensions-core"
import {
  cleanHTML, documentCounts, documentExcerpt, highlightLanguage, readHTML, readJSON, writeHTML, writeJSON,
  maxDocumentLength, safeLink, safeImage, validDimensions, styleToken,
  type Direction, type DocumentV1, type EditorPolicies, type HeadingLevel, type Mark, type RichTextValue,
} from "$lib/components/keyframery/core/rich-text-editor-model-core"
import {
  createUploads, type ImageUploadState, type UploadImage, type UploadOptions as ImageUploadOptions,
} from "$lib/components/keyframery/core/rich-text-editor-uploads-core"

export type { EditorCommand, EditorFeatures, MarkState, ImageUploadState, UploadImage }

function isInTable(state: EditorState) {
  const { $head } = state.selection
  for (let depth = $head.depth; depth > 0; depth--) {
    if ($head.node(depth).type.spec.tableRole === "row") return true
  }
  return false
}

export type ChangeReason =
  | "input" | "composition-commit" | "format" | "input-rule" | "paste" | "drop"
  | "insert-link" | "insert-image" | "upload-complete" | "insert-mention"
  | "slash-command" | "table-command" | "undo" | "redo" | "set-content" | "clear"

export type EditorValue = DocumentV1 | string
export type EditorBookmark = { anchor: number; head: number; revision: number }
export type EditorTarget = "start" | "end" | EditorBookmark
export type EditorQuery = { kind: "mention" | "slash" | "emoji"; query: string; from: number; to: number; revision: number }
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
  insertBelow?: EditorBookmark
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
  image: ReturnType<typeof selectionImage>
  codeLanguage?: string
  find: { query: string; index: number; total: number }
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
  extensions?: Extensions
  starterKit?: Partial<StarterKitOptions> | false
  features?: EditorFeatures
  headingLevels?: readonly HeadingLevel[]
  labels?: Readonly<Record<string, string>>
  maxLength?: number
  onReady?(editor: Editor): void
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
  editor: Editor
  view: EditorView
  run(run: (editor: Editor) => unknown, options?: ExecutionOptions): boolean
  find(query?: string): void
  findNext(direction?: 1 | -1): void
  prepareTable(): Promise<void>
  replaceMatch(value: string, all?: boolean): boolean
  block(action: "duplicate" | "copy" | "delete" | "up" | "down" | "move", position?: number, target?: number): boolean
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


export function editorQuery(state: EditorState, revision: number): EditorQuery | null {
  const { empty, $head } = state.selection
  if (!empty || !$head.parent.isTextblock || $head.parent.type.spec.code) return null
  if ($head.marks().some(mark => ["link", "code"].includes(mark.type.name))) return null
  const before = $head.parent.textBetween(Math.max(0, $head.parentOffset - 82), $head.parentOffset, "", "\ufffc")
  const match = /(?:^|\s)([@/:])([^\s@/:\ufffc]{0,80})$/u.exec(before)
  if (!match || ($head.parentOffset > 82 && match.index === 0 && before[0] === match[1])) return null
  const query = match[2] ?? ""
  return {
    kind: match[1] === "@" ? "mention" : match[1] === ":" ? "emoji" : "slash",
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
    case "image": case "imageSettings": case "removeImage": return "insert-image"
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
  const { defaultView: browser } = owner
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
  let plainPaste = false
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
  let editor: Editor
  let capture: Transaction | undefined
  let inputRuleTransactions: Transaction[] | undefined
  let pendingFind = ""
  let finder: ReturnType<typeof import("$lib/components/keyframery/core/rich-text-editor-find-core").createFind> | undefined
  let loadingFind = false
  let featureDoc: PMNode | undefined
  let tableLoad: Promise<void> | undefined
  let imageLoad: Promise<void> | undefined
  const empty = () => editor.schema.topNodeType.createAndFill()!
  const createState = (doc: PMNode) => EditorState.create({ doc, schema: editor.schema, plugins: view.state.plugins })
  const enabled = (feature: keyof EditorFeatures) => options.features?.[feature] !== false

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
    if (format === "json") return readJSON(value, options, editor.schema)
    if (typeof value !== "string") throw new Error("Invalid rich-text value")
    return format === "html" ? readHTML(value, owner, options, editor.schema) : markdown!.readMarkdown(value, options, editor.schema)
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
    if (query?.kind === "mention" && (options.enableMentions === false || !enabled("mentions") || isMarkdown)) query = null
    if (query?.kind === "emoji" && !enabled("emoji")) query = null
    if (query?.kind === "slash" && options.enableSlashMenu === false) query = null
    const $from = state.selection.$from
    return {
      ready, empty: emptyDocument(state.doc), composing: composing || view.composing, focused, revision, bookmark,
      marks, activeMarks: (Object.keys(marks) as Mark["type"][]).filter((mark) => marks[mark] === true),
      ...cachedCounts.value,
      excerpt: options.agentExcerpt ? documentExcerpt(state.doc, options.locale) : undefined,
      query, inTable: isInTable(state), link: selectionLink(state), image: selectionImage(state),
      canUndo: undoDepth(state) > 0, canRedo: redoDepth(state) > 0,
      codeLanguage: $from.parent.type.name === "codeBlock" ? $from.parent.attrs.language ?? "plaintext" : undefined,
      find: finder?.read(state.doc) ?? { query: pendingFind, total: 0, index: 0 },
    }
  }
  function publish() {
    if (destroyed) return
    loadDocumentFeatures()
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

  function loadDocumentFeatures() {
    const { doc } = view.state
    if (featureDoc === doc || tableLoad && imageLoad) return
    featureDoc = doc
    doc.descendants(node => {
      if (node.type.name === "table" && !tableLoad) {
        void prepareTable()
      }
      if (node.type.name === "image" && !imageLoad) {
        const extension = editor.extensionManager.extensions.find(item => item.name === "image")
        if (!extension?.options.resize?.enabled) return false
        imageLoad = import("$lib/components/keyframery/core/rich-text-editor-image-core").then(({ activateImageResize }) => {
          if (!destroyed) activateImageResize(editor, extension.options)
        }).catch(() => { imageLoad = undefined })
      }
      return !(tableLoad && imageLoad)
    })
  }

  function prepareTable() {
    const tableOptions = editor.extensionManager.extensions.find(item => item.name === "table")?.options
    return tableLoad ??= import("$lib/components/keyframery/core/rich-text-editor-table-core").then(({ activateTables }) => {
      if (!destroyed) activateTables(editor, tableOptions ?? {})
    }).catch(() => { tableLoad = undefined })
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
      if (next.doc.content.size > maxDocumentLength || !canRun() || !validDocument(next.doc) || exceedsLimit(state.doc, next.doc)) {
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

  function exceedsLimit(previous: PMNode, next: PMNode) {
    const limit = options.maxLength
    if (limit === undefined || !Number.isFinite(limit) || limit < 0) return false
    const length = documentCounts(next, options.locale).characterCount
    return length > limit && length > documentCounts(previous, options.locale).characterCount
  }
  function validDocument(doc: PMNode) {
    let valid = true
    doc.descendants(node => {
      if (!valid) return false
      if (node.type.name === "image") {
        const { src, alt, title, width, height, align } = node.attrs
        valid = !!safeImage(src, options.imagePolicy) && validDimensions(width == null ? undefined : Number(width)) &&
          validDimensions(height == null ? undefined : Number(height)) &&
          (alt == null || typeof alt === "string" && alt.length <= 2048) &&
          (title == null || typeof title === "string" && title.length <= 1024) &&
          (align == null || ["start", "center", "end"].includes(align))
      }
      if (node.isText) {
        const link = node.marks.find(mark => mark.type.name === "link")
        if (link && !safeLink(link.attrs.href, options.linkPolicy)) valid = false
        const highlight = node.marks.find(mark => mark.type.name === "highlight")
        if (highlight && highlight.attrs.color != null && !styleToken("highlight", highlight.attrs.color)) valid = false
        const style = node.marks.find(mark => mark.type.name === "textStyle")
        if (style) {
          const { color, fontFamily, fontSize } = style.attrs
          if ((color != null && !styleToken("color", color)) || (fontFamily != null && !styleToken("font", fontFamily))
            || (fontSize != null && !styleToken("size", fontSize))) valid = false
        }
      }
      return valid
    })
    return valid
  }
  let lastDispatch = false
  function notifyTransaction(before: EditorState, current: EditorState, transaction: Transaction, appendedTransactions: Transaction[], deferred = false) {
    editor.emit("transaction", { editor, transaction, appendedTransactions })
    if (!before.selection.eq(current.selection)) editor.emit("selectionUpdate", { editor, transaction })
    if (!deferred && !transaction.getMeta("preventUpdate") && !before.doc.eq(current.doc)) {
      editor.emit("update", { editor, transaction, appendedTransactions })
    }
    if (transaction.getMeta("focus")) editor.emit("focus", { editor, event: transaction.getMeta("focus").event, transaction })
    if (transaction.getMeta("blur")) editor.emit("blur", { editor, event: transaction.getMeta("blur").event, transaction })
  }
  function deliver(tr: Transaction) {
    if (destroyed) return
    const current = view.state
    if (capture) {
      if (!tr.before.eq(current.doc)) return
      for (const step of tr.steps) capture.step(step)
      capture.setSelection(Selection.fromJSON(capture.doc, tr.selection.toJSON()))
      if (tr.storedMarksSet) capture.setStoredMarks(tr.storedMarks)
      view.updateState(current.apply(tr))
      lastDispatch = true
      return
    }
    if (tr.docChanged) assignStructuralIds(tr)
    const result = current.applyTransaction(tr)
    if (!result.transactions.includes(tr)) {
      lastDispatch = false
      view.updateState(current)
      return
    }
    let next = result.state
    const transactions = [...result.transactions]
    const explicit = (tr.getMeta(changeMeta) ?? (tr.getMeta("keyframeryTaskToggle") && {
      reason: "format", event: tr.getMeta("keyframeryTaskToggle"),
    })) as Change | undefined
    const inputReason = tr.getMeta("inputRule") ? "input-rule" : tr.getMeta("uiEvent") as string | undefined
    const reason = explicit?.reason ?? (inputReason === "paste" || inputReason === "drop" || inputReason === "input-rule" ? inputReason : "input")
    if (tr.docChanged && ["paste", "drop"].includes(reason)) {
      const close = closeHistory(next.tr)
      next = next.apply(close)
      transactions.push(close)
    }
    if (inputRuleTransactions) {
      inputRuleTransactions.push(...transactions)
      view.updateState(next)
      lastDispatch = true
      return
    }
    editor.emit("beforeTransaction", { editor, transaction: tr, nextState: next })
    if (composing || view.composing) {
      compositionBase ??= current
      compositionSteps.push(...transactions)
      view.updateState(next)
      lastDispatch = true
      notifyTransaction(current, next, tr, transactions.slice(1), true)
      return
    }
    lastDispatch = accept(current, next, transactions, explicit ?? { reason, event: nativeEvent })
    if (lastDispatch) notifyTransaction(current, next, tr, transactions.slice(1))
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
    if (base) {
      const accepted = accept(base, view.state, steps, { reason: "composition-commit", event: compositionEvent })
      if (accepted && steps[0] && !base.doc.eq(view.state.doc)) editor.emit("update", { editor, transaction: steps[0], appendedTransactions: steps.slice(1) })
    }
    else publish()
    compositionEvent = undefined
    if (deferredExternal) reconcileExternal()
  }

  function prepareExecution(tr: Transaction, execution: ExecutionOptions, reason: ChangeReason) {
    const current = view.state
    if (execution.replaceQuery) {
      const requested = execution.replaceQuery
      if (!sameQuery(editorQuery(current, revision), requested)) return false
      tr.delete(requested.from, requested.to)
    } else if (execution.insertBelow) {
      const { anchor, head, revision: base } = execution.insertBelow
      if (base !== revision || !Number.isInteger(anchor) || anchor !== head ||
        anchor <= 0 || anchor > current.doc.content.size || current.doc.resolve(anchor).depth !== 0) return false
      tr.insert(anchor, current.schema.node("paragraph"))
      tr.setSelection(TextSelection.create(tr.doc, anchor + 1))
    } else if (execution.target) {
      const selection = selectionFor(current, execution.target, revision)
      if (!selection) return false
      tr.setSelection(selection)
      if (execution.source && typeof execution.target === "string" && !(selection instanceof TextSelection) &&
        (reason === "input" || reason === "insert-link")) {
        const position = execution.target === "start" ? 0 : current.doc.content.size
        tr.insert(position, current.schema.node("paragraph"))
        tr.setSelection(TextSelection.create(tr.doc, position + 1))
      }
    }
    return true
  }

  function dispatchCommand(tr: Transaction, execution: ExecutionOptions, reason: ChangeReason) {
    tr.setMeta(changeMeta, { reason, event: execution.event, source: execution.source } satisfies Change)
    if (execution.focus && !execution.source) tr.scrollIntoView()
    if (tr.docChanged && reason !== "undo" && reason !== "redo" && reason !== "input-rule") closeHistory(tr)
    lastDispatch = false
    view.dispatch(tr)
    if (lastDispatch && execution.focus && !execution.source) view.focus()
    return lastDispatch
  }

  function execute(command: EditorCommand, execution: ExecutionOptions = {}) {
    if (!command || typeof command !== "object" || !canRun() || composing || view.composing) return false
    if (command.type === "table" && (options.enableTables === false || !enabled("tables"))) return false
    if ((command.type === "image" || command.type === "imageSettings" || command.type === "removeImage") && !enabled("images")) return false
    if ((command.type === "link" || command.type === "unlink") && (!enabled("link") || options.starterKit === false || options.starterKit?.link === false)) return false
    if (command.type === "mention" && (options.enableMentions === false || !enabled("mentions"))) return false
    if (command.type === "align" && !enabled("textAlign")) return false
    if (command.type === "mark" && ((command.mark === "color" && !enabled("color")) || (command.mark === "highlight" && !enabled("highlight")))) return false
    if (command.type === "block") {
      if (command.block === "details" && !enabled("details")) return false
      if ((command.block === "callout" || command.block === "warning" || command.block === "success") && !enabled("callouts")) return false
      if (command.block === "taskList" && !enabled("tasks")) return false
      if (command.block === "codeBlock" && (!enabled("codeBlock") || options.starterKit === false || options.starterKit?.codeBlock === false)) return false
      if (command.block === "quote" && (options.starterKit === false || options.starterKit?.blockquote === false)) return false
      if (command.block === "heading" && (options.starterKit === false || options.starterKit?.heading === false ||
        !(options.headingLevels ?? options.starterKit?.heading?.levels ?? [1, 2, 3]).includes((command.level ?? 1) as HeadingLevel))) return false
    }
    if (isMarkdown && (command.type === "align" || command.type === "direction" || command.type === "mention"
      || (command.type === "mark" && !["bold", "italic", "strike", "code"].includes(command.mark)))) {
      warning("markdown", "unsupported-command")
      return false
    }
    const starterFeature = command.type === "mark" ? command.mark
      : command.type === "block" ? command.block
      : command.type === "rule" ? "horizontalRule"
      : command.type === "hardBreak" ? "hardBreak"
      : command.type === "undo" || command.type === "redo" ? "undoRedo" : undefined
    if (starterFeature && options.starterKit !== false && options.starterKit?.[starterFeature as keyof StarterKitOptions] === false) return false
    if (options.starterKit === false && starterFeature && ["bold", "italic", "strike", "underline", "code",
      "hardBreak", "horizontalRule", "bulletList", "orderedList", "undoRedo"].includes(starterFeature)) return false
    if (command.type === "undo" && uploads.cancelLast(undoDepth(view.state))) return true
    const target = execution.target ?? (execution.source === "agent"
      && (command.type === "insertText" || command.type === "link" && command.text !== undefined) ? "end" : undefined)
    if (execution.source && target && typeof target === "object" && target.anchor !== target.head
      && (command.type === "insertText" || command.type === "link" && command.text !== undefined)) return false
    const reason = execution.reason ?? commandReason(command)
    const current = view.state
    let transaction: Transaction | undefined
    const supported = editor.chain().command(props => {
      const { tr } = props
      const prepared = prepareExecution(tr, { ...execution, target }, reason)
      if (!prepared || !runEditorCommand(command, props, options, !!execution.source)) {
        tr.setMeta("preventDispatch", true)
        return false
      }
      if (execution.source && target && tr.docChanged) tr.setSelection(current.selection.map(tr.doc, tr.mapping))
      tr.setMeta("preventDispatch", true)
      transaction = tr
      return true
    }).run()
    return supported && !!transaction && dispatchCommand(transaction, execution, reason)
  }

  function run(callback: (editor: Editor) => unknown, execution: ExecutionOptions = {}) {
    if (!canRun() || composing || view.composing || capture) return false
    const current = view.state
    const tr = current.tr
    const reason = execution.reason ?? "format"
    if (!prepareExecution(tr, execution, reason)) return false
    const staged = tr.docChanged || tr.selectionSet
    if (staged) view.updateState(current.apply(tr))
    capture = tr
    try {
      if (callback(editor) === false) return false
    } finally {
      capture = undefined
      view.updateState(current)
    }
    if (!tr.docChanged && !tr.selectionSet && !tr.storedMarksSet && !staged) return true
    return dispatchCommand(tr, execution, reason)
  }

  const uploads = createUploads(host, {
    options: () => options,
    enabled: () => canRun() && enabled("images"),
    insert: (job, result) => {
      const state = view.state
      const image = state.schema.nodes.image
      if (!image) return false
      const node = image.create({ id: job.id, src: result.src, alt: job.alt, title: result.title?.slice(0, 500) ?? null })
      const tr = state.tr
      if (job.replacement) {
        const { from, to, text } = job.replacement
        if (from >= to || state.doc.textBetween(from, to) !== text) return false
        tr.replaceRangeWith(from, to, node)
      } else tr.insert(job.position, node)
      return tr.docChanged && dispatchCommand(tr, { event: job.event }, "upload-complete")
    },
    show: states => {
      if (destroyed) return
      view?.setProps({})
      options.onUploadStateChange?.(states)
    },
  })

  type Highlight = Awaited<ReturnType<typeof import("$lib/components/keyframery/core/rich-text-editor-highlight-core").loadCodeLanguage>>
  const highlightCache = new WeakMap<PMNode, ReturnType<Highlight>>()
  const highlighters = new Map<NonNullable<ReturnType<typeof highlightLanguage>>, Highlight | null>()
  let highlightDoc: PMNode | undefined
  let codeDecorations: Decoration[] = []
  function highlightedBlocks(doc: PMNode) {
    if (highlightDoc === doc) return codeDecorations
    highlightDoc = doc
    codeDecorations = []
    doc.descendants((node, pos) => {
      if (node.type.name !== "codeBlock") return
      const language = highlightLanguage(node.attrs.language)
      if (!language || !node.textContent) return false
      const highlight = highlighters.get(language)
      if (highlight === undefined) {
        highlighters.set(language, null)
        void import("$lib/components/keyframery/core/rich-text-editor-highlight-core")
          .then(({ loadCodeLanguage }) => loadCodeLanguage(language))
          .then(render => {
            if (destroyed) return
            highlighters.set(language, render)
            highlightDoc = undefined
            view.setProps({})
          }).catch(() => { /* Keep the code readable if an optional grammar fails to load. */ })
      }
      if (highlight) {
        const tokens = highlightCache.get(node) ?? highlight(node.textContent)
        highlightCache.set(node, tokens)
        for (const { from, to, style } of tokens) {
          if (to > from) codeDecorations.push(Decoration.inline(pos + 1 + from, pos + 1 + to, { "data-rte-code-token": "", style }))
        }
      }
      return false
    })
    return codeDecorations
  }
  const behavior = Extension.create({
    name: "keyframeryEditing",
    priority: 1000,
    addProseMirrorPlugins() {
      return [new Plugin({
        props: {
          decorations(state) {
            const decorations = finder?.decorations(state.doc) ?? []
            decorations.push(...highlightedBlocks(state.doc))
            return DecorationSet.create(state.doc, decorations).add(state.doc, uploads.decorations(state).find())
          },
        },
      })]
    },
  })
  const shortcut = (event: KeyboardEvent): EditorCommand | undefined => {
    if (!event.metaKey && !event.ctrlKey) return event.key === "Enter" && event.shiftKey ? { type: "hardBreak" } : undefined
    const key = event.key.toLowerCase()
    if (key === "z" || key === "y") return { type: key === "y" || event.shiftKey ? "redo" : "undo" }
    const marks = { b: "bold", i: "italic", u: "underline", x: "strike", e: "code" } as const
    if (Object.hasOwn(marks, key) && (key === "x" ? event.shiftKey : !event.shiftKey)) return { type: "mark", mark: marks[key as keyof typeof marks] }
  }

  const editorProps: Omit<DirectEditorProps, "state"> = {
    attributes: () => editorAttributes(options, ready),
    editable: canRun,
    dispatchTransaction: deliver,
    handleDOMEvents: {
      keydown: (_view, event) => {
        if (event.key !== "Tab" || !bypassTab || isComposing(event) || view.composing) return false
        bypassTab = false
        // Let the browser move focus without running extension keymaps for this Tab.
        return true
      },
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
    handleTextInput: (_view, from, to, text, defaultInsert) => {
      if (inputRuleTransactions || !canRun() || composing || view.composing) return false
      const base = view.state
      const transactions: Transaction[] = []
      inputRuleTransactions = transactions
      let handled: boolean
      try {
        handled = Boolean(view.someProp("handleTextInput", handler => handler(view, from, to, text, defaultInsert)))
      } finally {
        inputRuleTransactions = undefined
      }
      const [primary] = transactions
      if (!handled || !primary) return handled
      const next = view.state
      const reason = transactions.some(transaction => transaction.getMeta("inputRule")) ? "input-rule" : "input"
      editor.emit("beforeTransaction", { editor, transaction: primary, nextState: next })
      if (accept(base, next, transactions, { reason, event: nativeEvent })) {
        notifyTransaction(base, next, primary, transactions.slice(1))
      }
      return true
    },
    handleKeyDown: (_view, event) => {
      if (isComposing(event) || composing || view.composing || !canRun()) return false
      rememberEvent(event)
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "v") {
        plainPaste = true
        setTimeout(() => { plainPaste = false }, 500)
      }
      if (options.onKeyDown?.(event)) return true
      if (event.key === "Escape") bypassTab = true
      else if (event.key === "Tab") {
        if (isInTable(view.state) && enabled("tables")) {
          return run(instance => event.shiftKey ? instance.commands.goToPreviousCell() : instance.commands.goToNextCell(), { event, reason: "table-command" })
        }
        return execute({ type: event.shiftKey ? "outdent" : "indent" }, { event })
      } else bypassTab = false
      const command = shortcut(event)
      if (!command) return false
      execute(command, { event })
      return true
    },
    handleClick: (_view, pos, event) => {
      if (!canRun() || !(event.target instanceof Element) || !event.target.closest("a[href]")) return false
      const node = view.state.doc.resolve(pos)
      if (node.parent.inlineContent && !view.state.selection.empty) return false
      view.dispatch(view.state.tr.setSelection(TextSelection.near(node)))
      return true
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
    handlePaste: (_view, event, slice) => {
      if (!canRun()) return true
      const data = event.clipboardData
      const files = Array.from(data?.files ?? [])
      const plain = data?.getData("text/plain") ?? ""
      const html = data?.getData("text/html")
      const state = view.state
      const startRevision = revision
      const selected = state.selection
      const pastePlain = plainPaste || state.selection.$from.parent.type.spec.code
      plainPaste = false
      const link = !pastePlain && !selected.empty && !files.length ? safeLink(plain.trim(), options.linkPolicy) : null
      if (link && enabled("link")) return execute({ type: "link", href: link }, { event, reason: "paste" })
      if (!pastePlain && enabled("markdownPaste") && !html && !files.length && plain.length <= maxDocumentLength &&
        /(?:^|\n)(?:#{1,6} |[-*+] |\d{1,9}\. |> |```|~~~|\|.+\|)|\*\*\S[^\n]*?\*\*|~~\S[^\n]*?~~|\[[^\]\n]+\]\([^)\n]+\)|`[^`\n]+`/.test(plain)) {
        void loadMarkdown().then(codec => {
          if (!canRun() || revision !== startRevision || !view.state.selection.eq(selected)) return
          try {
            const doc = codec.readMarkdown(plain, options, editor.schema)
            const tr = view.state.tr
            if (selected.empty && selected.$from.parent.type.name === "paragraph" && !selected.$from.parent.content.size) {
              tr.replaceWith(selected.$from.before(), selected.$from.after(), doc.content)
            } else tr.replaceSelection(new Slice(doc.content, 0, 0))
            dispatchCommand(tr, { event }, "paste")
          } catch {
            dispatchCommand(view.state.tr.replaceSelection(slice), { event }, "paste")
          }
        }, () => {
          if (canRun() && revision === startRevision && view.state.selection.eq(selected)) dispatchCommand(view.state.tr.replaceSelection(slice), { event }, "paste")
        })
        return true
      }
      const { $from, empty } = selected
      const from = $from.parent
      const pastedDir = slice.content.firstChild?.attrs.dir
      const useDirection = empty && from.type.name === "paragraph" && !from.content.size && pastedDir
      if ((!files.length || !options.uploadImage) && !useDirection) return false
      if (slice.size) {
        const tr = state.tr
        if (useDirection) tr.setNodeAttribute($from.before(), "dir", pastedDir)
        if (!dispatchCommand(tr.replaceSelection(slice), { event }, "paste")) return true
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
  }
  // The renderer owns the server projection beside Tiptap's editable element.
  editor = new Editor({
    element: null,
    content: { type: "doc", content: [{ type: "paragraph" }] },
    extensions: [...editorExtensions({
      ...initial,
      extensions: undefined,
      readOptions: () => options,
      canUseInputRule: name => canRun() && !composing && !view?.composing && (name === "typography" || options.markdownShortcuts !== false),
    }), behavior, ...(initial.extensions ?? [])],
    editable: canRun(),
    injectCSS: false,
    enableInputRules: true,
    enablePasteRules: false,
    editorProps,
  })
  editor.mount(host)
  view = editor.view
  if (ready) view.updateState(createState(decodeInitial(initial.value)))

  function upload(files: readonly File[], input: UploadOptions = {}) {
    if (!canRun() || composing || view.composing || !enabled("images")) return false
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
    if (attrs !== attributesSignature || old.features?.placeholder !== options.features?.placeholder) {
      attributesSignature = attrs
      view.setProps({})
      editor.setEditable(canRun(), false)
      for (const checkbox of view.dom.querySelectorAll<HTMLButtonElement>("button[data-task-control]")) checkbox.disabled = !canRun()
    }
    if (options.features?.images === false || ((options.readOnly || options.disabled || !options.uploadImage) &&
      (old.readOnly !== options.readOnly || old.disabled !== options.disabled || old.uploadImage !== options.uploadImage))) uploads.clear()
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
      accepted = external
      editor.setEditable(canRun(), false)
      view.setProps({})
      publish()
      void (tableLoad ?? Promise.resolve()).then(() => { if (!destroyed) options.onReady?.(editor) })
    }, () => {
      if (!destroyed) warning("markdown", "codec-load-failed")
    })
  } else accepted = external
  queueMicrotask(() => {
    if (destroyed) return
    publish()
    if (!isMarkdown) {
      if (tableLoad) void tableLoad.then(() => { if (!destroyed) options.onReady?.(editor) })
      else options.onReady?.(editor)
    }
  })

  return {
    editor,
    view,
    execute,
    run,
    prepareTable,
    find(query = "") {
      if (!enabled("find")) return
      pendingFind = query.slice(0, 250)
      if (finder) {
        finder.query(pendingFind)
        view.setProps({})
        publish()
      } else if (pendingFind && !loadingFind) {
        loadingFind = true
        void import("$lib/components/keyframery/core/rich-text-editor-find-core").then(({ createFind }) => {
          if (destroyed) return
          finder = createFind()
          finder.query(pendingFind)
          view.setProps({})
          publish()
        }).catch(() => { loadingFind = false })
      }
    },
    findNext(direction = 1) {
      if (!enabled("find") || !finder) return
      finder.next(view, direction)
      publish()
    },
    replaceMatch(value, all = false) {
      if (!canRun() || !enabled("find") || composing || view.composing || typeof value !== "string") return false
      const tr = finder?.replace(view, value, all)
      return !!tr && dispatchCommand(tr, {}, "format")
    },
    block(action, position, target) {
      if (!canRun() || !enabled("dragHandle") || composing || view.composing) return false
      const state = view.state
      const { $from } = state.selection
      const start = position ?? ($from.depth === 0 ? $from.pos : $from.before(1))
      if (!Number.isInteger(start) || start < 0 || start >= state.doc.content.size) return false
      if (action === "copy") {
        const node = state.doc.nodeAt(start)
        if (!node || !browser?.navigator.clipboard) return false
        void browser.navigator.clipboard.writeText(node.textContent).catch(() => undefined)
        return true
      }
      const tr = state.tr
      return moveBlock(tr, action, start, target) && dispatchCommand(tr, { focus: true }, action === "move" ? "drop" : "format")
    },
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
      const tr = view.state.tr.replaceWith(0, view.state.doc.content.size, doc.content)
      tr.setSelection(Selection.atStart(tr.doc))
      const result = dispatchCommand(tr, execution, execution.reason ?? "set-content")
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
      editor.destroy()
    },
    upload,
    completeUpload: uploads.complete,
    retryUpload: uploads.retry,
    removeUpload: uploads.remove,
  }
}
