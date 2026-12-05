import { Extension, InputRule, Node, callOrReturn, getExtensionField, getSchema, mergeAttributes, textblockTypeInputRule, type Command, type CommandProps, type Editor, type Extensions, type JSONContent, type RawCommands } from "@tiptap/core"
import StarterKit, { type StarterKitOptions } from "@tiptap/starter-kit"
import { Placeholder } from "@tiptap/extensions"
import type { TableOptions } from "@tiptap/extension-table/table"
import { TableCell } from "@tiptap/extension-table/cell"
import { TableHeader } from "@tiptap/extension-table/header"
import { TableRow } from "@tiptap/extension-table/row"
import type { ImageOptions } from "@tiptap/extension-image"
import { Link } from "@tiptap/extension-link"
import { ListItem, TaskList, TaskItem, type TaskItemOptions } from "@tiptap/extension-list"
import { TextAlign } from "@tiptap/extension-text-align"
import { Highlight } from "@tiptap/extension-highlight"
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style"
import { Subscript } from "@tiptap/extension-subscript"
import { Superscript } from "@tiptap/extension-superscript"
import { Typography } from "@tiptap/extension-typography"
import { Mention } from "@tiptap/extension-mention"
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details"
import type { DOMOutputSpec, Schema } from "@tiptap/pm/model"
import { Plugin, TextSelection } from "@tiptap/pm/state"
import { closeHistory } from "@tiptap/pm/history"
import { safeLink, type EditorPolicies, type HeadingLevel } from "$lib/components/keyframery/core/rich-text-editor-model-core"

export type EditorFeatures = {
  tables?: boolean | Partial<TableOptions>
  images?: boolean | Partial<ImageOptions>
  link?: boolean | Partial<(typeof Link)["options"]>
  placeholder?: boolean | Partial<(typeof Placeholder)["options"]>
  codeBlock?: boolean | NonNullable<StarterKitOptions["codeBlock"]>
  mentions?: boolean
  emoji?: boolean | Readonly<Record<string, string>>
  details?: boolean
  callouts?: boolean
  highlight?: boolean
  color?: boolean
  textAlign?: boolean
  typography?: boolean
  find?: boolean
  dragHandle?: boolean
  markdownPaste?: boolean
  tasks?: boolean
}

type ExtensionOptions = EditorPolicies & {
  features?: EditorFeatures
  extensions?: Extensions
  starterKit?: Partial<StarterKitOptions> | false
  placeholder?: string
  headingLevels?: readonly HeadingLevel[]
  labels?: Readonly<Record<string, string>>
  readOptions?: () => ExtensionOptions
  canUseInputRule?: (name: string) => boolean
}
const config = <T>(value: boolean | T | undefined): Partial<T> => value && typeof value === "object" ? value : {}
const calloutKind = (kind: unknown) => kind === "warning" || kind === "success" ? kind : "note"

const BlockMetadata = Extension.create({
  name: "keyframeryDocumentAttributes",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          dir: {
            default: null,
            parseHTML: element => ["ltr", "rtl", "auto"].includes(element.dir) ? element.dir : null,
            renderHTML: attributes => attributes.dir ? { dir: attributes.dir } : {},
          },
        },
      },
      {
        types: ["listItem", "taskItem", "table", "tableRow", "tableCell", "tableHeader", "image"],
        attributes: {
          id: {
            default: null,
            parseHTML: element => element.getAttribute("data-rte-id"),
            renderHTML: attributes => attributes.id ? { "data-rte-id": attributes.id } : {},
          },
        },
      },
    ]
  },
})

const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      kind: {
        default: "note",
        parseHTML: element => calloutKind(element.getAttribute("data-rte-callout")),
        renderHTML: attrs => ({ "data-rte-callout": calloutKind(attrs.kind) }),
      },
    }
  },
  parseHTML() { return [{ tag: "aside[data-rte-callout]" }] },
  renderHTML({ HTMLAttributes }) { return ["aside", HTMLAttributes, 0] },
})

const EditorListItem = ListItem.extend({
  addKeyboardShortcuts() {
    const { Tab: _tab, "Shift-Tab": _shiftTab, ...keys } = this.parent?.() ?? {}
    return keys
  },
})
const EditorTaskItem = TaskItem.extend<TaskItemOptions & { taskLabel: () => string }>({
  addOptions() { return { ...this.parent!(), taskLabel: () => "Task" } },
  addKeyboardShortcuts() {
    const { Tab: _tab, "Shift-Tab": _shiftTab, ...keys } = this.parent?.() ?? {}
    return keys
  },
  addNodeView() {
    const { taskLabel } = this.options
    return ({ node: initial, editor, getPos, HTMLAttributes }) => {
      const owner = editor.view.dom.ownerDocument
      const dom = owner.createElement("li")
      const control = owner.createElement("button")
      const contentDOM = owner.createElement("div")
      for (const [key, value] of Object.entries(HTMLAttributes)) dom.setAttribute(key, String(value))
      dom.dataset.slot = "rich-text-editor-task-item"
      dom.dataset.type = "taskItem"
      control.type = "button"
      control.dataset.taskControl = ""
      control.setAttribute("role", "checkbox")
      control.contentEditable = "false"
      let current = initial
      function paint() {
        const checked = String(current.attrs.checked === true)
        dom.dataset.checked = checked
        dom.dataset.rteChecked = checked
        control.setAttribute("aria-checked", checked)
        control.setAttribute("aria-label", current.firstChild?.textContent.trim() || taskLabel())
        control.disabled = !editor.isEditable
      }
      const toggle = (event: MouseEvent) => {
        const position = getPos()
        if (!editor.isEditable || editor.view.composing || position === undefined) return
        const live = editor.state.doc.nodeAt(position)
        if (!live || live.type !== current.type) return
        const tr = closeHistory(editor.state.tr.setNodeAttribute(position, "checked", !live.attrs.checked))
        editor.view.dispatch(tr.setMeta("keyframeryTaskToggle", event))
        current = editor.state.doc.nodeAt(position) ?? current
        paint()
        if (event.detail > 0) editor.view.focus()
      }
      control.addEventListener("click", toggle)
      dom.append(control, contentDOM)
      paint()
      return {
        dom, contentDOM,
        stopEvent: event => event.target === control && !(event instanceof KeyboardEvent && event.type === "keydown" &&
          (event.metaKey || event.ctrlKey) && /^[zy]$/i.test(event.key)),
        ignoreMutation: mutation => mutation.type !== "selection" && !contentDOM.contains(mutation.target),
        update(next) {
          if (next.type !== current.type) return false
          current = next
          paint()
          return true
        },
        destroy: () => control.removeEventListener("click", toggle),
      }
    }
  },
})

const EditorImage = Node.create<ImageOptions>({
  name: "image",
  addOptions: () => ({ inline: false, HTMLAttributes: {}, allowBase64: false, resize: false }),
  inline() { return this.options.inline },
  group() { return this.options.inline ? "inline" : "block" },
  draggable: true,
  addAttributes() {
    return {
      src: { default: null }, alt: { default: null }, title: { default: null },
      width: { default: null }, height: { default: null },
      align: {
        default: null,
        parseHTML: element => element.getAttribute("data-rte-align"),
        renderHTML: attributes => attributes.align ? { "data-rte-align": attributes.align } : {},
      },
    }
  },
  parseHTML: () => [{ tag: 'img[src]:not([src^="data:"])' }],
  renderHTML({ HTMLAttributes }) { return ["img", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)] },
  addCommands() {
    return { setImage: attrs => ({ commands }) => commands.insertContent({ type: this.name, attrs }) }
  },
})

const tableActions = [
  "addColumnBefore", "addColumnAfter", "deleteColumn", "addRowBefore", "addRowAfter", "deleteRow", "deleteTable",
  "mergeCells", "splitCell", "toggleHeaderColumn", "toggleHeaderRow", "toggleHeaderCell", "mergeOrSplit",
  "setCellAttribute", "goToNextCell", "goToPreviousCell", "fixTables", "setCellSelection",
] as const
export const tableCommands = new WeakMap<Editor, Partial<RawCommands>>()

// The persisted schema and basic insertion stay synchronous. Editing and resizing attach when a table exists.
const EditorTable = Node.create<Partial<TableOptions>>({
  name: "table",
  content: "tableRow+",
  tableRole: "table",
  isolating: true,
  group: "block",
  parseHTML: () => [{ tag: "table" }],
  renderHTML({ node, HTMLAttributes }) {
    const cols: DOMOutputSpec[] = []
    for (let index = 0; index < (node.firstChild?.childCount ?? 0); index++) {
      const { colspan, colwidth } = node.firstChild!.child(index).attrs
      for (let col = 0; col < colspan; col++) cols.push(["col", { style: colwidth?.[col] ? `width: ${colwidth[col]}px` : null }])
    }
    const table: DOMOutputSpec = ["table", mergeAttributes(this.options.HTMLAttributes ?? {}, HTMLAttributes), ["colgroup", ...cols], ["tbody", 0]]
    return this.options.renderWrapper ? ["div", { class: "tableWrapper" }, table] : table
  },
  extendNodeSchema(extension) {
    return { tableRole: callOrReturn(getExtensionField(extension, "tableRole", extension)) }
  },
  addCommands() {
    // All forwarded commands retain their installed Tiptap signatures, including `can()` and `chain()`.
    const forwarded = Object.fromEntries(tableActions.map(name => [name,
      (...args: unknown[]) => (props: CommandProps) => {
        const command = tableCommands.get(props.editor)?.[name] as ((...args: unknown[]) => Command) | undefined
        return command?.(...args)(props) ?? false
      },
    ]))
    return {
      ...forwarded,
      insertTable: ({ rows = 3, cols = 3, withHeaderRow = true } = {}) => ({ tr, dispatch, editor }) => {
        if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows * cols > 50_000) return false
        if (dispatch) {
          const { table, tableRow, tableHeader, tableCell } = editor.schema.nodes
          if (!table || !tableRow || !tableHeader || !tableCell) return false
          const content = Array.from({ length: rows }, (_, row) => {
            const cell = withHeaderRow && row === 0 ? tableHeader : tableCell
            return tableRow.create(null, Array.from({ length: cols }, () => cell.createAndFill()!))
          })
          const offset = tr.selection.from + 1
          tr.replaceSelectionWith(table.create(null, content)).scrollIntoView()
          tr.setSelection(TextSelection.near(tr.doc.resolve(offset)))
        }
        return true
      },
    }
  },
})

const EditorMention = Mention.extend({
  // Keyframery's textbox and listbox already own asynchronous suggestions.
  addProseMirrorPlugins() { return [] },
}).configure({ HTMLAttributes: { "data-slot": "rich-text-editor-mention" } })

function starterOptions(input: Partial<StarterKitOptions> | false | undefined): Partial<StarterKitOptions> {
  // Keep the document and paragraph available when the preset is disabled.
  if (input !== false) return input ?? {}
  return {
    bold: false, italic: false, strike: false, underline: false, code: false, blockquote: false,
    heading: false, bulletList: false, orderedList: false, listItem: false, codeBlock: false,
    horizontalRule: false, hardBreak: false, undoRedo: false, dropcursor: false, gapcursor: false,
  }
}

export function editorExtensions(options: ExtensionOptions = {}, projection = false): Extensions {
  const features = options.features
  const starter = starterOptions(options.starterKit)
  const current = () => options.readOptions?.() ?? options
  const headingLevels = () => {
    const live = current()
    const options = starterOptions(live.starterKit)
    return live.headingLevels ?? (options.heading ? options.heading.levels : undefined) ?? [1, 2, 3]
  }
  const allowed = (name: string) => {
    const options = current()
    const live = starterOptions(options.starterKit)
    if (name === "taskItem") return options.features?.tasks !== false
    if (name === "codeBlock" && options.features?.codeBlock === false) return false
    if (name === "typography") return options.features?.typography !== false
    return live[name as keyof StarterKitOptions] !== false
  }
  const GuardedStarterKit = StarterKit.extend({
    addExtensions() {
      return (this.parent?.() ?? []).map(extension => extension.extend({
        addKeyboardShortcuts() {
          const existing = this.parent?.() ?? {}
          if (extension.name === "listKeymap") delete existing.Tab
          return Object.fromEntries(Object.entries(existing).map(([key, press]) => [key, (...args: Parameters<typeof press>) => {
            if (!allowed(extension.name)) return false
            if (extension.name === "heading" && !headingLevels().includes(Number(key.at(-1)) as HeadingLevel)) return false
            return press(...args)
          }]))
        },
        addInputRules() {
          const heading = extension.name === "heading" ? this.editor.schema.nodes.heading : undefined
          const rules = heading
            ? ([1, 2, 3, 4, 5, 6] as const).map(level => textblockTypeInputRule({
              find: new RegExp(`^(#{${level}})\\s$`),
              type: heading,
              getAttributes: { level },
            }))
            : this.parent?.() ?? []
          return rules.map((rule, index) => new InputRule({
            find: rule.find, undoable: rule.undoable,
            handler: context => {
              if (options.canUseInputRule?.(extension.name) === false || !allowed(extension.name)) return null
              if (extension.name === "heading" && !headingLevels().includes((index + 1) as HeadingLevel)) return null
              return rule.handler(context)
            },
          }))
        },
      }))
    },
  })
  // Keep schema nodes and marks available when a host turns off their authoring tools.
  // An existing draft must keep its structure and stay readable.
  const schemaOptions = Object.fromEntries(Object.entries(starter).filter(([, value]) => value !== false))
  const extensions: Extensions = [
    GuardedStarterKit.configure({
      ...schemaOptions,
      ...(starter.undoRedo === false && { undoRedo: false }),
      ...(starter.dropcursor === false && { dropcursor: false }),
      ...(starter.gapcursor === false && { gapcursor: false }),
      listItem: false,
      heading: {
        ...(starter.heading || {}),
        levels: [1, 2, 3, 4, 5, 6],
      },
      codeBlock: { ...(starter.codeBlock || {}), defaultLanguage: null, ...config(features?.codeBlock) },
      link: false,
      trailingNode: false,
    }),
    BlockMetadata, EditorListItem,
    Link.extend({
      addAttributes() {
        return { ...this.parent?.(), title: { default: null } }
      },
    }).configure({
      ...(starter.link || {}),
      ...config(features?.link),
      HTMLAttributes: { target: null, rel: "noreferrer noopener" },
      openOnClick: false,
      autolink: config(features?.link).autolink ?? (starter.link || {}).autolink ?? true,
      linkOnPaste: config(features?.link).linkOnPaste ?? (starter.link || {}).linkOnPaste ?? true,
      defaultProtocol: "https",
      isAllowedUri: href => !!safeLink(href, current().linkPolicy),
      shouldAutoLink: href => current().features?.link !== false && allowed("link") && !!safeLink(href, current().linkPolicy),
    }),
    TextStyle, Color, FontFamily, FontSize,
    Highlight.configure({ multicolor: true }),
    Subscript.extend({ excludes: "subscript superscript" }),
    Superscript.extend({ excludes: "subscript superscript" }),
    TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["start", "center", "end", "justify"] }),
    TaskList.extend({
      addKeyboardShortcuts() {
        const keys = this.parent?.() ?? {}
        return Object.fromEntries(Object.entries(keys).map(([key, press]) => [key, (...args: Parameters<typeof press>) =>
          current().features?.tasks !== false && press(...args),
        ]))
      },
    }),
    EditorTaskItem.extend({
      addInputRules() {
        return (this.parent?.() ?? []).map(rule => new InputRule({
          find: rule.find, undoable: rule.undoable,
          handler: props => options.canUseInputRule?.("taskItem") !== false && allowed("taskItem") ? rule.handler(props) : null,
        }))
      },
    }).configure({ nested: true, taskLabel: () => current().labels?.task ?? "Task" }),
    EditorTable.configure({
      resizable: !projection && features?.tables !== false,
      renderWrapper: true,
      HTMLAttributes: { "data-slot": "rich-text-editor-table" },
      ...config(features?.tables),
    }),
    TableRow, TableHeader.configure({ HTMLAttributes: { scope: "col" } }), TableCell,
    EditorImage.configure({
      ...config(features?.images),
      allowBase64: false,
      HTMLAttributes: { "data-slot": "rich-text-editor-image" },
      resize: projection || features?.images === false ? false : config(features?.images).resize ?? {
        enabled: true, minWidth: 48, minHeight: 32, alwaysPreserveAspectRatio: true,
      },
    }),
    EditorMention,
    Details.extend({
      addProseMirrorPlugins() {
        return [new Plugin({
          appendTransaction: (transactions, previous, current) => {
            if (this.editor.view.composing || !previous.selection.empty || !current.selection.empty ||
              !transactions.some(transaction => transaction.selectionSet)) return
            const { $head } = current.selection
            for (let depth = 2; depth <= $head.depth; depth++) {
              if ($head.node(depth).type.name !== "detailsContent") continue
              const details = $head.node(depth - 1)
              const summary = details.firstChild
              if (details.attrs.open || !summary) continue
              // Resolve inside the visible summary using the candidate document. The view may still contain the old DOM.
              const start = $head.start(depth - 1) + 1
              const position = previous.selection.head < $head.pos ? start : start + summary.content.size
              return current.tr.setSelection(TextSelection.create(current.doc, position))
            }
          },
        })]
      },
    }).configure({
      persist: true, openWithoutDelay: true,
      renderToggleButton({ element, isOpen }) {
        const labels = current().labels
        element.contentEditable = "false"
        // The toggle is a control. ProseMirror must not turn its pointer press into a text selection.
        element.onmousedown = event => event.preventDefault()
        element.setAttribute("aria-expanded", String(isOpen))
        element.setAttribute("aria-label", isOpen
          ? labels?.collapseDetails ?? "Collapse details content"
          : labels?.expandDetails ?? "Expand details content")
      },
    }),
    DetailsContent, DetailsSummary, Callout,
  ]
  if (!projection) extensions.push(Placeholder.configure({
    emptyEditorClass: "is-editor-empty",
    emptyNodeClass: "is-empty",
    showOnlyCurrent: true,
    includeChildren: true,
    ...config(features?.placeholder),
    placeholder: context => {
      const currentOptions = current()
      if (currentOptions.features?.placeholder === false || context.editor.isEmpty || !context.hasAnchor ||
        !context.editor.state.selection.empty) return ""
      const placeholder = config(currentOptions.features?.placeholder).placeholder
      return typeof placeholder === "function" ? placeholder(context) : placeholder ?? currentOptions.placeholder ?? "Type / for commands"
    },
  }))
  if (!projection) extensions.push(Typography.extend({
    addInputRules() {
      return (this.parent?.() ?? []).map(rule => new InputRule({
        find: rule.find, undoable: rule.undoable,
        handler: props => options.canUseInputRule?.("typography") !== false && allowed("typography") ? rule.handler(props) : null,
      }))
    },
  }))
  return [...extensions, ...(options.extensions ?? [])]
}

let projectionSchema: Schema | undefined
export function defaultEditorSchema() {
  return projectionSchema ??= getSchema(editorExtensions({}, true))
}

const detailsSummaryText = "Details"
export function detailsNode(summary = detailsSummaryText) {
  return {
    type: "details",
    attrs: { open: true },
    content: [
      { type: "detailsSummary", content: [{ type: "text", text: summary }] },
      { type: "detailsContent", content: [{ type: "paragraph" }] },
    ] satisfies [JSONContent, JSONContent],
  }
}
