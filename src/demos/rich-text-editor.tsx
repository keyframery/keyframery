"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

export const meta = { name: "Rich Text Editor", group: "Workspace" }

export const play = [{ click: "[data-editor-demo=start]", wait: 900 }]

const beats = [
  ["select", 1250],
  ["bold", 1200],
  ["tracking", 220],
  ["insert", 1400],
  ["link", 1400],
  ["save", 3000],
  ["replay", 720],
  ["reset", 1450],
] as const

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
  const [playing, setPlaying] = React.useState(false)
  const [cycle, setCycle] = React.useState(0)
  const [replaying, setReplaying] = React.useState(false)
  const defaults = layout === "composer" && toolbar === "inline" && counts === "both" &&
    radius === 12 && measure === 64 && height === 192 && !surface && !ink && !mutedInk && !toolbarColor && !selection &&
    placeholder === "Write a reply…" && floatingToolbar && markdownShortcuts && enableTables && enableSlashMenu &&
    enableMentions && !readOnly && spellCheck

  React.useEffect(() => {
    const frame = stage.current
    if (!frame || !playing || !defaults || reduced) return
    const owner = frame.ownerDocument
    let timer: ReturnType<typeof setTimeout> | undefined
    let visible = false
    let index = 0
    let remaining = 0
    let scheduled = 0

    function pause() {
      if (timer !== undefined) {
        clearTimeout(timer)
        remaining = Math.max(0, scheduled - performance.now())
        timer = undefined
      }
    }
    function resume() {
      if (!visible || owner.hidden || timer !== undefined) return
      scheduled = performance.now() + remaining
      timer = setTimeout(() => {
        timer = undefined
        const [name, hold] = beats[index]
        index = (index + 1) % beats.length
        frame?.querySelector<HTMLElement>(`[data-editor-demo="${name}"]`)?.click()
        remaining = hold
        resume()
      }, remaining)
    }
    function visibility() {
      if (visible && !owner.hidden) resume()
      else pause()
    }
    function yieldToUser(event: Event) {
      if (!event.isTrusted) return
      pause()
      setPlaying(false)
      setReplaying(false)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.6
      visibility()
    }, { threshold: [0, 0.6] })
    observer.observe(frame)
    owner.addEventListener("visibilitychange", visibility)
    owner.addEventListener("pointerdown", yieldToUser, true)
    owner.addEventListener("keydown", yieldToUser, true)
    return () => {
      pause()
      observer.disconnect()
      owner.removeEventListener("visibilitychange", visibility)
      owner.removeEventListener("pointerdown", yieldToUser, true)
      owner.removeEventListener("keydown", yieldToUser, true)
    }
  }, [playing, defaults, reduced])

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
    "--rich-text-editor-selection": selection || "color-mix(in oklab, var(--ring) 23%, var(--accent))",
  } as React.CSSProperties

  return (
    <div ref={stage} data-editor-playing={playing && defaults && !reduced ? "" : undefined} className="w-full min-w-0 max-w-[630px]">
      <RichTextEditor
        key={reduced ? "poster" : cycle}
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
        <button type="button" data-editor-demo="start" onClick={() => { if (defaults && !reduced) setPlaying(true) }} />
        <button type="button" data-editor-demo="select" onClick={() => { if (active()) selectPhrase(date) }} />
        <button type="button" data-editor-demo="bold" onClick={() => { if (active()) command("bold") }} />
        <button type="button" data-editor-demo="tracking" onClick={() => { if (active()) selectPhrase("tracking page") }} />
        <button type="button" data-editor-demo="insert" onClick={() => { if (active()) command("insert") }} />
        <button type="button" data-editor-demo="link" onClick={() => {
          if (!active()) return
          const items = stage.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
          Array.from(items).find(item => item.textContent?.trim() === "Link")?.click()
        }} />
        <button type="button" data-editor-demo="save" onClick={() => {
          if (!active()) return
          const input = stage.current?.querySelector<HTMLInputElement>("[data-slot=rich-text-editor-link-popover] input[name=href]")
          if (!input?.form) return
          input.value = tracking
          input.form.requestSubmit()
          const selection = stage.current?.ownerDocument.getSelection()
          if (selection?.rangeCount) selection.collapseToEnd()
          const link = stage.current?.querySelector<HTMLAnchorElement>(`a[href="${tracking}"]`)
          if (link?.textContent === "tracking page") setStatus("saved")
        }} />
        <button type="button" data-editor-demo="replay" onClick={() => { if (active()) setReplaying(true) }} />
        <button type="button" data-editor-demo="reset" onClick={() => {
          if (!active()) return
          setReplaying(false)
          setValue(reply)
          setStatus("idle")
          setCycle(current => current + 1)
        }} />
      </div>
      {replaying && <span className="absolute start-3 top-3 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground" data-agent-hidden>Replaying</span>}
    </div>
  )
}
