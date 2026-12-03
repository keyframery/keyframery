"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

export const meta = { name: "Rich Text Editor", group: "Workspace" }

export const play = [
  { click: "[data-editor-demo=select]", wait: 1200 },
  { click: "[data-editor-demo=bold]", wait: 1150 },
  { click: "[data-editor-demo=insert]", wait: 1250 },
  { click: "[data-editor-demo=link]", wait: 1650 },
  { click: "[data-editor-demo=save]", wait: 1800 },
]

export const controls = {
  layout: { type: "select", label: "Layout", options: ["composer", "document"], default: "composer", group: "Layout" },
  toolbar: { type: "select", label: "Toolbar", options: ["inline", "sticky", "hidden"], default: "inline", group: "Layout" },
  counts: { type: "select", label: "Counts", options: ["both", "words", "characters", "none"], default: "both", group: "Layout" },
  radius: { type: "slider", label: "Radius", min: 0, max: 24, default: 12, unit: "px", group: "Layout" },
  measure: { type: "slider", label: "Reading measure", min: 28, max: 74, default: 64, unit: "ch", group: "Layout" },
  height: { type: "slider", label: "Minimum height", min: 128, max: 290, default: 192, unit: "px", group: "Layout" },
  surface: { type: "color", label: "Paper", default: "", group: "Colours" },
  ink: { type: "color", label: "Text", default: "", group: "Colours" },
  mutedInk: { type: "color", label: "Secondary text", default: "", group: "Colours" },
  toolbarColor: { type: "color", label: "Toolbar", default: "", group: "Colours" },
  selection: { type: "color", label: "Selection", default: "", group: "Colours" },
  placeholder: { type: "text", label: "Placeholder", default: "Write a reply…", group: "Behaviour" },
  floatingToolbar: { type: "switch", label: "Selection tools", default: true, group: "Behaviour" },
  markdownShortcuts: { type: "switch", label: "Markdown shortcuts", default: true, group: "Behaviour" },
  enableTables: { type: "switch", label: "Tables", default: true, group: "Behaviour" },
  enableSlashMenu: { type: "switch", label: "Slash menu", default: true, group: "Behaviour" },
  enableMentions: { type: "switch", label: "Mentions", default: true, group: "Behaviour" },
  readOnly: { type: "switch", label: "Read only", default: false, group: "Behaviour" },
  spellCheck: { type: "switch", label: "Spellcheck", default: true, group: "Behaviour" },
} as const

const date = "Friday, 4 December"
const tracking = "https://example.com/tracking"
const reply: DocumentV1 = {
  version: 1, type: "doc", blocks: [
    { type: "paragraph", content: [{ type: "text", text: "Hi Morgan," }] },
    { type: "paragraph", content: [{ type: "text", text: `Your replacement is on its way. It should arrive by ${date}. You can follow its progress on the tracking page.` }] },
    { type: "paragraph", content: [{ type: "text", text: "Thanks for your patience,\nMina" }] },
  ],
}
const finished: DocumentV1 = {
  ...reply,
  blocks: [reply.blocks[0], { type: "paragraph", content: [
    { type: "text", text: "Your replacement is on its way. It should arrive by " },
    { type: "text", text: date, marks: [{ type: "bold" }] },
    { type: "text", text: ". You can follow its progress on the " },
    { type: "text", text: "tracking page", marks: [{ type: "link", href: tracking }] },
    { type: "text", text: "." },
  ] }, reply.blocks[2]],
}
const people = [{ id: "morgan", label: "Morgan Day" }, { id: "mina", label: "Mina Patel" }]
const motionQuery = "(prefers-reduced-motion: reduce)"
const reducedMotion = () => matchMedia(motionQuery).matches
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
  layout = "composer", toolbar = "inline", counts = "both",
  radius = 12, measure = 64, height = 192,
  surface = "", ink = "", mutedInk = "", toolbarColor = "", selection = "",
  placeholder = "Write a reply…", floatingToolbar = true, markdownShortcuts = true,
  enableTables = true, enableSlashMenu = true, enableMentions = true, readOnly = false, spellCheck = true,
}: DemoProps = {}) {
  const stage = React.useRef<HTMLDivElement>(null)
  const reduced = React.useSyncExternalStore(subscribeMotion, reducedMotion, () => false)
  const [value, setValue] = React.useState<DocumentV1>(reply)
  const [status, setStatus] = React.useState<"idle" | "saved">("idle")
  const [sent, setSent] = React.useState(false)
  const defaults = layout === "composer" && toolbar === "inline" && counts === "both" &&
    radius === 12 && measure === 64 && height === 192 && !surface && !ink && !mutedInk && !toolbarColor && !selection &&
    placeholder === "Write a reply…" && floatingToolbar && markdownShortcuts && enableTables && enableSlashMenu &&
    enableMentions && !readOnly && spellCheck

  const active = () => defaults && !reduced && !document.hidden
  const command = (name: string) =>
    stage.current?.querySelector<HTMLElement>(`[data-slot=rich-text-editor-toolbar] [data-command="${name}"]`)?.click()

  function selectPhrase(phrase: string) {
    const editable = stage.current?.querySelector<HTMLElement>("[data-slot=rich-text-editor-editable]")
    if (!editable) return
    const owner = editable.ownerDocument
    const walker = owner.createTreeWalker(editable, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const from = node.textContent?.indexOf(phrase) ?? -1
      if (from < 0) continue
      editable.focus({ preventScroll: true })
      owner.getSelection()?.setBaseAndExtent(node, from, node, from + phrase.length)
      return
    }
  }

  const theme = {
    "--rich-text-editor-radius": `${radius}px`,
    "--rich-text-editor-measure": `${measure}ch`,
    "--rich-text-editor-min-height": `${height}px`,
    ...(surface && { "--rich-text-editor-surface": surface }),
    ...(ink && { "--rich-text-editor-ink": ink }),
    ...(mutedInk && { "--rich-text-editor-muted-ink": mutedInk }),
    ...(toolbarColor && { "--rich-text-editor-toolbar": toolbarColor }),
    ...(selection && { "--rich-text-editor-selection": selection }),
  } as React.CSSProperties

  return (
    <div ref={stage} className="w-full min-w-0 max-w-[630px]">
      <RichTextEditor
        key={reduced ? "poster" : "draft"}
        value={reduced ? finished : value}
        onValueChange={next => { if (typeof next !== "string") setValue(next) }}
        label="Reply to Morgan"
        subtitle="Order #4281"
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
        saveState={reduced ? "saved" : status}
        style={theme}
        footerAction={<Button size="sm" variant="primary" disabled={readOnly || sent} data-agent-confirm="Send the demo reply to Morgan" onClick={() => setSent(true)}>{sent ? "Reply sent" : "Send reply"}</Button>}
      />
      <div hidden data-agent-hidden>
        <button type="button" data-editor-demo="select" onClick={() => { if (active()) selectPhrase(date) }} />
        <button type="button" data-editor-demo="bold" onClick={() => { if (active()) command("bold") }} />
        <button type="button" data-editor-demo="insert" onClick={() => {
          if (!active()) return
          selectPhrase("tracking page")
          command("insert")
        }} />
        <button type="button" data-editor-demo="link" onClick={() => {
          if (active()) stage.current?.querySelector<HTMLElement>('[role=menuitem][aria-label="Link"]')?.click()
        }} />
        <button type="button" data-editor-demo="save" onClick={() => {
          if (!active()) return
          const input = stage.current?.querySelector<HTMLInputElement>("[data-slot=rich-text-editor-link-popover] input[name=href]")
          if (!input?.form) return
          input.value = tracking
          input.form.requestSubmit()
          const selection = stage.current?.ownerDocument.getSelection()
          if (selection?.rangeCount) selection.collapseToEnd()
          setStatus("saved")
        }} />
      </div>
    </div>
  )
}
