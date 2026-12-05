"use client"

import * as React from "react"
import type { Editor } from "@tiptap/core"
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
  { click: "[data-editor-demo=move]", wait: 2400 },
]

export const controls = {
  layout: { type: "select", label: "Layout", options: ["document", "composer"], default: "document", group: "Layout" },
  toolbar: { type: "select", label: "Toolbar", options: ["inline", "sticky", "hidden"], default: "inline", group: "Layout" },
  counts: { type: "select", label: "Counts", options: ["both", "words", "characters", "none"], default: "both", group: "Layout" },
  radius: { type: "slider", label: "Radius", min: 0, max: 24, default: 12, unit: "px", group: "Layout" },
  measure: { type: "slider", label: "Reading measure", min: 28, max: 74, default: 68, unit: "ch", group: "Layout" },
  height: { type: "slider", label: "Minimum height", min: 128, max: 340, default: 240, unit: "px", group: "Layout" },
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

const release = "Release notes"
const summary = "Drafts now save as you type, so you can close a note and pick it up later."
const takeaway = "Start with a clean page, then make it yours."
const typed = "Made for the way you write."
const emptyLine: DocumentV1["blocks"][number] = { type: "paragraph", content: [] }
const draft: DocumentV1 = {
  type: "doc", version: 1, blocks: [
    { type: "heading", level: 1, content: [{ type: "text", text: release }] },
    { type: "paragraph", content: [{ type: "text", text: summary }] },
    { type: "paragraph", content: [{ type: "text", text: takeaway }] },
    { ...emptyLine },
  ],
}
const finished: DocumentV1 = {
  ...draft,
  blocks: [
    draft.blocks[0], draft.blocks[1],
    { type: "paragraph", content: [
      { type: "text", text: "Made for " },
      { type: "text", text: "the way you write", marks: [{ type: "bold" }] },
      { type: "text", text: "." },
    ] },
    { type: "list", kind: "task", items: [{
      id: "release-checklist", checked: false,
      blocks: [{ type: "paragraph", content: [{ type: "text", text: "Share the release notes" }] }],
    }] },
    draft.blocks[2],
    { ...emptyLine },
  ],
}
const people = [{ id: "morgan", label: "Morgan Day" }, { id: "mina", label: "Mina Patel" }]
const motionQuery = "(prefers-reduced-motion: reduce)"
function subscribeMotion(update: () => void) {
  const media = matchMedia(motionQuery)
  media.addEventListener("change", update)
  return () => media.removeEventListener("change", update)
}

type DemoProps = Pick<React.ComponentProps<typeof RichTextEditor>,
  "layout" | "toolbar" | "counts" | "placeholder" | "floatingToolbar" | "markdownShortcuts" |
  "enableTables" | "enableSlashMenu" | "enableMentions" | "readOnly" | "spellCheck"
> & {
  radius?: number; measure?: number; height?: number
  surface?: string; ink?: string; mutedInk?: string; toolbarColor?: string; selection?: string
}

export default function RichTextEditorDemo({
  layout = "document", toolbar = "inline", counts = "both",
  radius = 12, measure = 68, height = 240,
  surface = "", ink = "", mutedInk = "", toolbarColor = "", selection = "",
  placeholder = "Type / for commands", floatingToolbar = true, markdownShortcuts = true,
  enableTables = true, enableSlashMenu = true, enableMentions = true, readOnly = false, spellCheck = true,
}: DemoProps = {}) {
  const stage = React.useRef<HTMLDivElement>(null)
  const ready = React.useRef<Editor | null>(null)
  const reduced = React.useSyncExternalStore(subscribeMotion, () => matchMedia(motionQuery).matches, () => false)
  const [saved, setSaved] = React.useState(false)
  const defaults = layout === "document" && toolbar === "inline" && counts === "both" &&
    radius === 12 && measure === 68 && height === 240 && !surface && !ink && !mutedInk && !toolbarColor && !selection &&
    placeholder === "Type / for commands" && floatingToolbar && markdownShortcuts && enableTables && enableSlashMenu &&
    enableMentions && !readOnly && spellCheck
  const onReady = React.useCallback((editor: Editor) => { ready.current = editor }, [])
  const active = () => defaults && !reduced && !document.hidden && !!ready.current && !ready.current.isDestroyed

  function typeFirst() {
    if (!active()) return
    ready.current?.chain().focus("end", { scrollIntoView: false }).insertContent({ type: "text", text: "Made for " }).run()
  }
  function selectPhrase(phrase: string) {
    if (!active()) return
    const editor = ready.current
    editor?.state.doc.descendants((node, position) => {
      const start = node.text?.indexOf(phrase) ?? -1
      if (start >= 0) editor.commands.setTextSelection({ from: position + start, to: position + start + phrase.length })
    })
  }
  function openSlash() {
    if (!active()) return
    ready.current?.chain().focus("end", { scrollIntoView: false }).splitBlock()
      .insertContent({ type: "text", text: "/task" }).run()
  }
  function insertTask() {
    if (!active()) return
    const task = stage.current?.querySelector<HTMLElement>('[data-slot=rich-text-editor-slash-item]')
    task?.click()
    if (ready.current?.isActive("taskItem")) ready.current.commands.insertContent("Share the release notes")
  }
  function moveBlock() {
    if (!active()) return
    const editor = ready.current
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
    setSaved(editor?.getText().trimEnd().endsWith(takeaway) ?? false)
  }

  const theme = {
    "--rich-text-editor-radius": `${radius}px`,
    "--rich-text-editor-measure": `${measure}ch`,
    "--rich-text-editor-min-height": `${height}px`,
    "--rich-text-editor-surface": surface || undefined,
    "--rich-text-editor-ink": ink || undefined,
    "--rich-text-editor-muted-ink": mutedInk || undefined,
    "--rich-text-editor-toolbar": toolbarColor || undefined,
    "--rich-text-editor-selection": selection || undefined,
  } as React.CSSProperties

  return (
    <div ref={stage} className="w-full min-w-0 max-w-[52rem]">
      <RichTextEditor
        key={reduced ? "poster" : "draft"}
        defaultValue={reduced ? finished : draft}
        onReady={onReady}
        onValueChange={(_, details) => {
          if (details.source === "agent") stage.current?.dispatchEvent(new CustomEvent("keyframery:agent-action", { bubbles: true }))
          setSaved(false)
        }}
        label="Release notes draft"
        subtitle="Product updates"
        placeholder={placeholder}
        layout={layout}
        toolbar={toolbar}
        counts={counts}
        floatingToolbar={floatingToolbar}
        markdownShortcuts={markdownShortcuts}
        enableTables={enableTables}
        enableSlashMenu={enableSlashMenu}
        enableMentions={enableMentions}
        readOnly={readOnly}
        spellCheck={spellCheck}
        searchMentions={async query => people.filter(person => person.label.toLowerCase().includes(query.toLowerCase()))}
        saveState={reduced || saved ? "saved" : "idle"}
        style={theme}
      />
      <div hidden data-agent-hidden>
        <button type="button" data-editor-demo="type-first" onClick={typeFirst} />
        <button type="button" data-editor-demo="type-rest" onClick={() => { if (active()) ready.current?.commands.insertContent({ type: "text", text: typed.slice(9) }) }} />
        <button type="button" data-editor-demo="select" onClick={() => selectPhrase("the way you write")} />
        <button type="button" data-editor-demo="slash" onClick={openSlash} />
        <button type="button" data-editor-demo="task" onClick={insertTask} />
        <button type="button" data-editor-demo="move" onClick={moveBlock} />
      </div>
    </div>
  )
}
