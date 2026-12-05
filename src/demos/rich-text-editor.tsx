"use client"

import * as React from "react"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/ui/button"
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

export const meta = { name: "Rich Text Editor", group: "Workspace" }

export const play = [
  { click: "[data-editor-demo=type-first]", wait: 650 },
  { click: "[data-editor-demo=type-rest]", wait: 1400 },
  { click: "[data-editor-demo=select]", wait: 1100 },
  { click: "[data-slot=rich-text-editor-floating-command][data-command=bold]", wait: 1450 },
  { click: "[data-editor-demo=slash]", wait: 1400 },
  { click: "[data-editor-demo=task]", wait: 800 },
  { hover: "[data-slot=rich-text-editor-editable] > p:nth-of-type(2)", wait: 850 },
  { click: "[data-editor-demo=move]", unhover: "[data-slot=rich-text-editor-editable]", wait: 2400 },
]

export const controls = {
  layout: { type: "select", label: "Layout", options: ["document", "composer"], default: "document", group: "Layout" },
  toolbar: { type: "select", label: "Toolbar", options: ["inline", "sticky", "hidden"], default: "inline", group: "Layout" },
  counts: { type: "select", label: "Counts", options: ["both", "words", "characters", "none"], default: "both", group: "Layout" },
  radius: { type: "slider", label: "Radius", min: 0, max: 24, default: 12, unit: "px", group: "Layout" },
  measure: { type: "slider", label: "Reading measure", min: 28, max: 74, default: 68, unit: "ch", group: "Layout" },
  height: { type: "slider", label: "Minimum height", min: 120, max: 760, default: 120, unit: "px", group: "Layout" },
  surface: { type: "color", label: "Paper", default: "", group: "Colours" },
  ink: { type: "color", label: "Text", default: "", group: "Colours" },
  mutedInk: { type: "color", label: "Secondary text", default: "", group: "Colours" },
  toolbarColor: { type: "color", label: "Toolbar", default: "", group: "Colours" },
  selection: { type: "color", label: "Selection", default: "", group: "Colours" },
  placeholder: { type: "text", label: "Placeholder", default: "Type / for commands", group: "Behaviour" },
  floatingToolbar: { type: "switch", label: "Selection tools", default: true, group: "Behaviour" },
  markdownShortcuts: { type: "switch", label: "Markdown shortcuts", default: true, group: "Behaviour" },
  enableTables: { type: "switch", label: "Tables", default: true, group: "Behaviour" },
  enableSlashMenu: { type: "switch", label: "Slash menu", default: true, group: "Behaviour" },
  enableMentions: { type: "switch", label: "Mentions", default: true, group: "Behaviour" },
  readOnly: { type: "switch", label: "Read only", default: false, group: "Behaviour" },
  spellCheck: { type: "switch", label: "Spellcheck", default: true, group: "Behaviour" },
} as const

const workspace = "Changes stay in your workspace."
const leadIn = " Pick up "
const emphasis = "where you left off"

function paragraph(text: string): DocumentV1["blocks"][number] {
  return { type: "paragraph", content: [{ type: "text", text }] }
}

const poster: DocumentV1 = {
  type: "doc", version: 1, blocks: [
    { type: "heading", level: 1, content: [{ type: "text", text: "Release notes" }] },
    { type: "paragraph", content: [
      { type: "text", text: "Autosave is live.", marks: [{ type: "bold" }] },
      { type: "text", text: " See the " },
      { type: "text", text: "editor guide", marks: [{ type: "link", href: "https://keyframery.com/docs/components/rich-text-editor" }] },
      { type: "text", text: " or ask " },
      { type: "mention", id: "morgan", label: "Morgan Day" },
      { type: "text", text: " about " },
      { type: "text", text: "draft.save()", marks: [{ type: "code" }] },
      { type: "text", text: " before " },
      { type: "text", text: "Friday’s rollout", marks: [{ type: "highlight", value: "yellow" }] },
      { type: "text", text: "." },
    ] },
    paragraph(workspace),
    { type: "heading", level: 2, content: [{ type: "text", text: "Launch checklist" }] },
    { type: "list", kind: "task", items: [
      { id: "review-copy", checked: true, blocks: [paragraph("Review the release notes")] },
      { id: "verify-autosave", checked: true, blocks: [paragraph("Verify autosave on mobile")] },
      { id: "publish-guide", checked: false, blocks: [paragraph("Publish the help page")] },
    ] },
    { type: "quote", blocks: [paragraph("I switched devices halfway through and my draft was right there.")] },
    { type: "table", id: "rollout", rows: [
      ["Surface", "Rollout", "Lead"],
      ["Editor", "Live", "Morgan"],
      ["Comments", "Preview", "Mina"],
    ].map((row, index) => ({
      id: `rollout-row-${index}`,
      cells: row.map((text, column) => ({ id: `rollout-cell-${index}-${column}`, header: index === 0, blocks: [paragraph(text)] })),
    })) },
    { type: "callout", kind: "note", blocks: [paragraph("Drafts stay private until you share them.")] },
  ],
}
const reply: DocumentV1 = {
  type: "doc", version: 1, blocks: [paragraph("The release notes are ready. I’ll check the help page before Friday.")],
}
const people = [
  { id: "morgan", label: "Morgan Day", description: "Product" },
  { id: "mina", label: "Mina Patel", description: "Support" },
]

type DemoProps = Pick<React.ComponentProps<typeof RichTextEditor>,
  "layout" | "toolbar" | "counts" | "placeholder" | "floatingToolbar" | "markdownShortcuts" |
  "enableTables" | "enableSlashMenu" | "enableMentions" | "readOnly" | "spellCheck"
> & {
  radius?: number; measure?: number; height?: number
  surface?: string; ink?: string; mutedInk?: string; toolbarColor?: string; selection?: string
}

export default function RichTextEditorDemo({
  layout = "document", toolbar = "inline", counts = "both",
  radius = 12, measure = 68, height = 120,
  surface = "", ink = "", mutedInk = "", toolbarColor = "", selection = "",
  placeholder = "Type / for commands", floatingToolbar = true, markdownShortcuts = true,
  enableTables = true, enableSlashMenu = true, enableMentions = true, readOnly = false, spellCheck = true,
}: DemoProps = {}) {
  const stage = React.useRef<HTMLDivElement>(null)
  const ready = React.useRef<Editor | null>(null)
  const [saved, setSaved] = React.useState(true)
  const [sent, setSent] = React.useState(false)
  const defaults = layout === "document" && toolbar === "inline" && counts === "both" &&
    radius === 12 && measure === 68 && height === 120 && !surface && !ink && !mutedInk && !toolbarColor && !selection &&
    placeholder === "Type / for commands" && floatingToolbar && markdownShortcuts && enableTables && enableSlashMenu &&
    enableMentions && !readOnly && spellCheck
  const onReady = React.useCallback((editor: Editor) => { ready.current = editor }, [])
  const activeEditor = () => {
    const editor = ready.current
    return defaults && !document.hidden && editor && !editor.isDestroyed ? editor : undefined
  }

  function typeFirst() {
    const editor = activeEditor()
    if (!editor) return
    editor.state.doc.forEach((block, position) => {
      if (block.textContent === workspace) {
        editor.chain().focus(position + block.nodeSize - 1, { scrollIntoView: false })
          .insertContent({ type: "text", text: leadIn }).run()
      }
    })
  }
  function selectPhrase(phrase: string) {
    const editor = activeEditor()
    editor?.state.doc.descendants((node, position) => {
      const start = node.text?.indexOf(phrase) ?? -1
      if (start >= 0) editor.commands.setTextSelection({ from: position + start, to: position + start + phrase.length })
    })
  }
  function openSlash() {
    const editor = activeEditor()
    if (!editor) return
    editor.state.doc.forEach((block, position) => {
      if (block.type.name === "taskList") {
        editor.chain().focus(undefined, { scrollIntoView: false })
          .insertContentAt(position + block.nodeSize, { type: "paragraph", content: [{ type: "text", text: "/task" }] })
          .run()
      }
    })
  }
  function insertTask() {
    const editor = activeEditor()
    if (!editor) return
    const task = stage.current?.querySelector<HTMLElement>('[data-slot=rich-text-editor-slash-item]')
    task?.click()
    if (editor.isActive("taskItem")) editor.commands.insertContent("Share the rollout update")
  }
  function moveBlock() {
    const editor = activeEditor()
    const editable = editor?.view.dom
    const source = editable?.querySelector<HTMLElement>(":scope > p:nth-of-type(2)")
    const task = editable?.querySelector<HTMLElement>(':scope > ul[data-type="taskList"]')
    const handle = stage.current?.querySelector<HTMLElement>('[data-slot=rich-text-editor-block-handle]')
    if (!source || !task || !handle || !editable) return

    const from = source.getBoundingClientRect()
    source.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true, pointerType: "mouse", clientX: from.left, clientY: from.top + from.height / 2,
    }))
    const transfer = new DataTransfer()
    handle.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true, dataTransfer: transfer }))
    const to = task.getBoundingClientRect()
    const drop = { bubbles: true, cancelable: true, clientX: to.left + 26, clientY: to.bottom - 3, dataTransfer: transfer }
    task.dispatchEvent(new DragEvent("dragover", drop))
    task.dispatchEvent(new DragEvent("drop", drop))
    handle.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: transfer }))
    editor?.commands.blur()
    setSaved(editable.querySelector(":scope > ul + p")?.textContent?.endsWith(`${emphasis}.`) ?? false)
  }

  function send() {
    const editor = ready.current
    if (!editor || editor.isDestroyed || !editor.isEditable || editor.view.composing || !editor.getText().trim()) return
    editor.commands.clearContent()
    setSent(true)
  }

  const theme = {
    "--rich-text-editor-radius": `${radius}px`,
    "--rich-text-editor-measure": `${measure}ch`,
    "--rich-text-editor-min-height": layout === "document" || height !== 120 ? `${height}px` : undefined,
    "--rich-text-editor-inset": layout === "document" ? "clamp(2.5rem, 5cqi, 3rem)" : undefined,
    "--rich-text-editor-surface": surface || undefined,
    "--rich-text-editor-ink": ink || undefined,
    "--rich-text-editor-muted-ink": mutedInk || undefined,
    "--rich-text-editor-toolbar": toolbarColor || undefined,
    "--rich-text-editor-selection": selection || undefined,
  } as React.CSSProperties

  return (
    <div ref={stage} className="w-full min-w-0 max-w-[52rem]" onKeyDownCapture={event => {
      if (layout !== "composer" || event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.altKey ||
        event.shiftKey || event.nativeEvent.isComposing || !ready.current?.view.dom.contains(event.target as Node)) return
      event.preventDefault()
      event.stopPropagation()
      send()
    }}>
      <RichTextEditor
        key={layout}
        defaultValue={layout === "composer" ? reply : poster}
        onReady={onReady}
        onValueChange={(_, details) => {
          if (details.source === "agent") stage.current?.dispatchEvent(new CustomEvent("keyframery:agent-action", { bubbles: true }))
          setSaved(false)
          setSent(false)
        }}
        label={layout === "composer" ? "Release note reply" : "Release notes draft"}
        subtitle={layout === "document" ? "Product updates" : undefined}
        placeholder={placeholder}
        layout={layout}
        toolbar={toolbar}
        counts={layout === "composer" ? "none" : counts}
        floatingToolbar={floatingToolbar}
        markdownShortcuts={markdownShortcuts}
        enableTables={enableTables}
        enableSlashMenu={enableSlashMenu}
        enableMentions={enableMentions}
        readOnly={readOnly}
        spellCheck={spellCheck}
        searchMentions={async query => people.filter(person => person.label.toLowerCase().includes(query.toLowerCase()))}
        saveState={saved ? "saved" : "idle"}
        footerAction={layout === "composer" && <Button type="button" size="sm" variant="primary" disabled={readOnly}
          aria-keyshortcuts="Meta+Enter Control+Enter" onClick={send}>Send <span aria-hidden className="opacity-70">⌘↵</span></Button>}
        style={theme}
      />
      {layout === "composer" && sent && <p role="status" className="mt-2 text-xs text-muted-foreground">Comment sent.</p>}
      <div hidden data-agent-hidden>
        <span data-editor-demo="type-first" onClick={typeFirst} />
        <span data-editor-demo="type-rest" onClick={() => activeEditor()?.commands.insertContent({ type: "text", text: `${emphasis}.` })} />
        <span data-editor-demo="select" onClick={() => selectPhrase(emphasis)} />
        <span data-editor-demo="slash" onClick={openSlash} />
        <span data-editor-demo="task" onClick={insertTask} />
        <span data-editor-demo="move" onClick={moveBlock} />
      </div>
    </div>
  )
}
