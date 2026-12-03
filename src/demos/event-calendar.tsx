"use client"

import * as React from "react"
import type { ChangeDetails } from "@ui-sdk/core"

import { Button } from "@/components/ui/button"
import { EventCalendar, type View } from "@/components/ui/event-calendar"
import { clinicDate, clinicOptions, followUpId } from "@/examples/event-calendar/fixtures"
import { useCalendarProof } from "@/examples/event-calendar/use-proof"

export const meta = { name: "Event Calendar", group: "Workspace" }

export const controls = {
  view: { type: "select", label: "View", options: ["week", "month", "day", "agenda", "year"], default: "week", group: "Layout" },
  density: { type: "select", label: "Density", options: ["comfortable", "compact"], default: "comfortable", group: "Layout" },
  radius: { type: "slider", label: "Event corners", min: 0, max: 16, step: 1, default: 6, unit: "px", group: "Layout" },
  hourHeight: { type: "slider", label: "Hour height", min: 36, max: 84, step: 2, default: 60, unit: "px", group: "Layout" },
  eventLimit: { type: "slider", label: "Month event limit", min: 1, max: 5, step: 1, default: 3, group: "Layout" },
  agendaDays: { type: "slider", label: "Agenda length", min: 1, max: 14, step: 1, default: 7, group: "Layout" },
  showWeekends: { type: "switch", label: "Show weekends", default: true, group: "Layout" },
  surface: { type: "color", label: "Surface", default: "", group: "Colours" },
  ink: { type: "color", label: "Main text", default: "", group: "Colours" },
  gridLine: { type: "color", label: "Grid lines", default: "", group: "Colours" },
  offHours: { type: "color", label: "Off hours", default: "", group: "Colours" },
  accent: { type: "color", label: "Selected event and now line", default: "", group: "Colours" },
  eventFill: { type: "color", label: "Event fill", default: "", group: "Colours" },
  weekStartsOn: { type: "select", label: "Week starts", options: ["Monday", "Sunday", "Saturday"], default: "Monday", group: "Behaviour" },
  hourCycle: { type: "select", label: "Hour cycle", options: ["locale", "h23", "h12"], default: "locale", group: "Behaviour" },
  timeZone: { type: "select", label: "Display zone", options: ["America/New_York", "Asia/Kolkata", "UTC"], default: "America/New_York", group: "Behaviour" },
  showNow: { type: "switch", label: "Now line", default: true, group: "Behaviour" },
  snapMinutes: { type: "select", label: "Snap (minutes)", options: ["5", "15", "30", "60"], default: "15", group: "Behaviour" },
  editable: { type: "switch", label: "Edit events", default: true, group: "Behaviour" },
  allowOverlap: { type: "switch", label: "Allow overlap", default: true, group: "Behaviour" },
} as const

type DemoProps = {
  view?: View
  density?: "comfortable" | "compact"
  radius?: number
  hourHeight?: number
  eventLimit?: number
  agendaDays?: number
  showWeekends?: boolean
  surface?: string
  ink?: string
  gridLine?: string
  offHours?: string
  accent?: string
  eventFill?: string
  weekStartsOn?: "Monday" | "Sunday" | "Saturday"
  hourCycle?: "locale" | "h12" | "h23"
  timeZone?: string
  showNow?: boolean
  snapMinutes?: "5" | "15" | "30" | "60"
  editable?: boolean
  allowOverlap?: boolean
}

const weekStarts = { Sunday: 0, Monday: 1, Saturday: 6 } as const
const slot = (name: string) => `[data-slot="event-calendar-${name}"]`

function inputValue(element: HTMLInputElement | HTMLSelectElement, value: string) {
  const prototype = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, value)
  element.dispatchEvent(new Event("input", { bubbles: true }))
  element.dispatchEvent(new Event("change", { bubbles: true }))
}

function showStory(root: HTMLElement) {
  const click = (selector: string) => root.querySelector<HTMLElement>(selector)?.click()
  const overlay = (selector: string) => document.querySelector<HTMLElement>(`[role="dialog"] ${selector}`)
  return [
    { action: () => click(slot("next")), hold: 1300 },
    { action: () => click(slot("previous")), hold: 900 },
    { action: () => click(`${slot("event")}[data-event-id="${followUpId}"]`), hold: 2100 },
    { action: () => Array.from(root.querySelectorAll("button")).find((button) => button.textContent === "Edit time")?.click(), hold: 450 },
    { action: () => {
      const start = overlay('input[name="start"]') as HTMLInputElement | null
      const end = overlay('input[name="end"]') as HTMLInputElement | null
      if (start) inputValue(start, "2026-12-04T15:00")
      if (end) inputValue(end, "2026-12-04T16:00")
    }, hold: 800 },
    { action: () => overlay('button[type="submit"]')?.click(), hold: 500 },
    { action: () => click(`${slot("day-strip")} ${slot("day-button")}[data-date="2026-12-04"]`), hold: 1300 },
    { action: () => {
      const view = root.querySelector<HTMLSelectElement>('select[aria-label="Calendar view"]')
      if (view) inputValue(view, "month")
    }, hold: 1500 },
    { action: () => click(slot("more")), hold: 2400 },
  ]
}

/* The gallery runner plays a single pass. This demo owns its story so the
   controlled fixtures can reset between passes and pause with an open editor. */
function useSchedulePlayback(
  stage: React.RefObject<HTMLDivElement | null>, customized: boolean, replay: number,
  reset: () => void, onStop: () => void,
) {
  const api = React.useRef({ reset, onStop })
  const pausedByCustomization = React.useRef(false)
  const lastReplay = React.useRef(0)
  api.current = { reset, onStop }

  React.useLayoutEffect(() => {
    const root = stage.current
    if (!root) return
    if (customized) {
      pausedByCustomization.current = true
      root.dataset.schedulePlayback = "stopped"
      api.current.onStop()
      return
    }
    const manual = replay !== lastReplay.current
    lastReplay.current = replay
    if (!manual && pausedByCustomization.current) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (!manual && new URLSearchParams(window.location.search).get("play") === "off") return
    if (!manual && motion.matches) {
      api.current.onStop()
      return
    }

    const story = showStory(root)
    let index = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let visible = false
    let disposed = false
    const wasPaused = () => !visible || document.hidden
    const clear = () => {
      clearTimeout(timer)
      timer = undefined
    }
    const stop = () => {
      disposed = true
      clear()
      root.removeAttribute("data-autoplaying")
    }
    const cancel = () => {
      if (disposed) return
      stop()
      root.dataset.schedulePlayback = "stopped"
      api.current.onStop()
    }
    const schedule = (wait: number) => {
      if (disposed || timer !== undefined || wasPaused()) return
      const speed = Number.parseFloat(getComputedStyle(root).getPropertyValue("--kf-speed")) || 1
      root.dataset.schedulePlayback = "playing"
      root.setAttribute("data-autoplaying", "")
      timer = setTimeout(() => {
        timer = undefined
        if (wasPaused()) return
        if (index === story.length) {
          api.current.reset()
          index = 0
          schedule(900)
          return
        }
        const step = story[index++]
        step.action()
        schedule(step.hold)
      }, motion.matches ? wait : wait * speed)
    }
    const visibility = () => {
      if (disposed) return
      if (wasPaused()) {
        clear()
        root.removeAttribute("data-autoplaying")
        root.dataset.schedulePlayback = "paused"
      } else schedule(1000)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRect.height >= Math.min(160, entry.boundingClientRect.height)
      visibility()
    }, { threshold: [0, 0.15, 0.3, 0.6, 1] })
    observer.observe(root)
    const interaction = (event: Event) => {
      if (!event.isTrusted) return
      if (event.type === "keydown") {
        cancel()
        return
      }
      const target = event.target
      if (!(target instanceof Element)) return
      if (root.contains(target) || target.closest('[role="dialog"], [role="alertdialog"]')) cancel()
    }
    const agent = (event: Event) => {
      if (event.target instanceof Element && (root.contains(event.target) || event.target.contains(root))) cancel()
    }
    document.addEventListener("visibilitychange", visibility)
    document.addEventListener("pointerdown", interaction, true)
    document.addEventListener("keydown", interaction, true)
    document.addEventListener("keyframery:agent-action", agent, true)
    motion.addEventListener("change", cancel)
    return () => {
      observer.disconnect()
      stop()
      document.removeEventListener("visibilitychange", visibility)
      document.removeEventListener("pointerdown", interaction, true)
      document.removeEventListener("keydown", interaction, true)
      document.removeEventListener("keyframery:agent-action", agent, true)
      motion.removeEventListener("change", cancel)
    }
  }, [stage, customized, replay])
}

export default function EventCalendarDemo({
  view = "week", density = "comfortable", radius = 6, hourHeight = 60, eventLimit = 3, agendaDays = 7, showWeekends = true,
  surface = "", ink = "", gridLine = "", offHours = "", accent = "", eventFill = "",
  weekStartsOn = "Monday", hourCycle = "locale", timeZone = "America/New_York",
  showNow = true, snapMinutes = "15", editable = true, allowOverlap = true,
}: DemoProps) {
  const stage = React.useRef<HTMLDivElement>(null)
  const changes = useCalendarProof()
  const [cycle, setCycle] = React.useState(0)
  const [replay, setReplay] = React.useState(0)
  const [stopped, setStopped] = React.useState(false)
  const customized = view !== "week" || density !== "comfortable" || radius !== 6 || hourHeight !== 60 ||
    eventLimit !== 3 || agendaDays !== 7 || !showWeekends || Boolean(surface || ink || gridLine || offHours || accent || eventFill) ||
    weekStartsOn !== "Monday" || hourCycle !== "locale" || timeZone !== clinicOptions.timeZone || !showNow || snapMinutes !== "15" || !editable || !allowOverlap
  const designatedView = view !== "week" ? view : eventLimit !== 3 ? "month" : agendaDays !== 7 ? "agenda" : "week"
  const interruptOnAgent = ({ source }: ChangeDetails) => {
    if (source === "agent") stage.current?.dispatchEvent(new CustomEvent("keyframery:agent-action", { bubbles: true }))
  }
  const theme = {
    "--event-calendar-event-radius": radius === 6 ? undefined : `${radius}px`,
    "--event-calendar-hour-height": hourHeight === 60 ? undefined : `${hourHeight}px`,
    "--event-calendar-surface": surface || undefined,
    "--event-calendar-ink": ink || undefined,
    "--event-calendar-grid-line": gridLine || undefined,
    "--event-calendar-off-hours": offHours || undefined,
    "--event-calendar-accent": accent || undefined,
    "--event-calendar-event-surface": eventFill || undefined,
  } as React.CSSProperties

  useSchedulePlayback(stage, customized, replay, () => setCycle((value) => value + 1), () => setStopped(true))

  return <div ref={stage} className="grid w-full min-w-0 self-start gap-2">
    <EventCalendar {...clinicOptions} key={`${cycle}/${designatedView}`} defaultView={designatedView} defaultDate={clinicDate}
      density={density} eventLimit={eventLimit} agendaDays={agendaDays} showWeekends={showWeekends}
      timeZone={timeZone} weekStartsOn={weekStarts[weekStartsOn]} hourCycle={hourCycle}
      showNow={showNow} snapMinutes={Number(snapMinutes)} editable={editable} allowOverlap={allowOverlap} style={theme}
      onViewChange={(_, details) => interruptOnAgent(details)}
      onDateChange={(_, details) => interruptOnAgent(details)}
      onSelectedEventIdChange={(_, details) => interruptOnAgent(details)}
      onEventActivate={(_, details) => interruptOnAgent(details)}
      onEventsChange={(events, details) => {
        interruptOnAgent(details)
        changes(events, details)
      }} />
    {(!allowOverlap || stopped) && <div className="flex flex-wrap items-center justify-between gap-2">
      {!allowOverlap && <p className="text-xs text-muted-foreground">New changes are checked for same-calendar conflicts.</p>}
      {stopped && !customized && <Button type="button" size="sm" onClick={() => {
        setCycle((value) => value + 1)
        setReplay((value) => value + 1)
        setStopped(false)
      }}>Replay schedule</Button>}
    </div>}
  </div>
}
