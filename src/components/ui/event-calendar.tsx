"use client"

export * from "@/components/primitives/event-calendar"

/*
 * --event-calendar-surface        Calendar surface (background)
 * --event-calendar-ink            Calendar text (foreground)
 * --event-calendar-grid-line      Day and hour rules (border)
 * --event-calendar-off-hours      Off-hours and spill-date surface (muted)
 * --event-calendar-accent         Today's date, the now line and its time (a warm red: oklch(0.63 0.21 25), brighter in dark)
 * --event-calendar-event-surface  Fill of an event with no category colour (accent)
 * --event-calendar-event-radius   Event corners (6px)
 * --event-calendar-hour-height    Hour height (60px comfortable, 48px compact)
 */

import * as React from "react"

import {
  calendarSettings, calendarViews, entryLabel, type CalendarEvent, type EventCalendarOptions, type RemoveScope, type EventCalendarState, type EventInput, type ScheduleCell, type View,
} from "@/components/core/event-calendar"
import { civilAt, formatClock, formatDuration, formatRange, parseInstant, safeLink } from "@/components/core/event-calendar-date"
import {
  calendarModel, editorInstants, editorValues, readEditor, type CalendarCard, type CalendarCell, type Ghost,
} from "@/components/core/event-calendar-model"
import {
  EventCalendarRoot, EventCalendarToolbar, EventCalendarHeading, EventCalendarPrevious, EventCalendarNext,
  EventCalendarToday, EventCalendarDateTrigger, EventCalendarViewTrigger, EventCalendarFiltersTrigger, EventCalendarCreate,
  EventCalendarViewport, EventCalendarDayStrip, EventCalendarDayButton, EventCalendarTimeRail, EventCalendarGrid,
  EventCalendarRow, EventCalendarColumnHeader, EventCalendarCell, EventCalendarDateButton, EventCalendarEvent,
  EventCalendarResizeStart, EventCalendarResizeEnd, EventCalendarMore, EventCalendarNow, EventCalendarPreview,
  EventCalendarAgenda, EventCalendarAgendaGroup, EventCalendarAgendaList, EventCalendarAgendaItem, EventCalendarDetails,
  EventCalendarOverflow, EventCalendarEditor, EventCalendarEmpty, EventCalendarStatus, eventCalendarMotion, eventCalendarPress,
} from "@/components/primitives/event-calendar"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/ui/date-picker"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Popover, PopoverContent, PopoverTitle } from "@/components/ui/popover"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { TimeInput } from "@/components/ui/time-input"
import { createToaster, ToastRegion } from "@/components/ui/toast"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

type Model = ReturnType<typeof calendarModel>
type Style = React.CSSProperties & Record<`--${string}`, string | number | undefined>

const surface = "bg-[var(--event-calendar-surface,var(--background))] text-[color:var(--event-calendar-ink,var(--foreground))]"
const border = "border-[var(--event-calendar-grid-line,var(--border))]"
/* Hour and day rules sit a step lighter than the frame, so events read first. */
const rule = "border-[color-mix(in_oklab,var(--event-calendar-grid-line,var(--border))_72%,transparent)]"
const muted = "bg-[var(--event-calendar-off-hours,var(--muted))]"
/* Weekends and off-hours are tints, light enough that the week never reads as half disabled. */
const weekend = "bg-[color-mix(in_oklab,var(--event-calendar-off-hours,var(--muted))_30%,transparent)]"
const offHours = "bg-[color-mix(in_oklab,var(--event-calendar-off-hours,var(--muted))_55%,transparent)]"
/* Unavailable and background ranges: a fine hatch over the off-hours tone. */
const hatch = "bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_12%,transparent)_5px_6.5px)]"
/* The accent is resolved once on the root: --event-calendar-accent, else a warm red. */
const accentDefaults = "[--ec-accent:var(--event-calendar-accent,oklch(0.63_0.21_25))] dark:[--ec-accent:var(--event-calendar-accent,oklch(0.7_0.19_25))] [--ec-mix:14%] dark:[--ec-mix:22%] [--ec-tone:58%] dark:[--ec-tone:42%]"
/* The readout tag a drag or keyboard move shows: neutral dark, red when the drop is refused. */
const tagClass = "pointer-events-none absolute z-40 grid w-max max-w-56 gap-px rounded-[7px] bg-[oklch(0.24_0_0)] px-2 py-1 text-[11px] leading-[1.25] text-white shadow-[0_6px_16px_-6px_rgb(0_0_0/0.45)] dark:bg-[oklch(0.34_0_0)] data-[invalid=true]:bg-destructive data-[invalid=true]:text-white"
const keyClass = cn(
  "inline-flex min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[13px] leading-none font-medium shadow-xs hover:bg-accent aria-disabled:opacity-50",
  "@max-[660px]:min-h-10",
  eventCalendarPress,
)
const primary = cn(keyClass, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")
/* Previous, Today and Next share one key, split by hairlines. */
const navKey = cn("inline-flex h-8 min-w-8 cursor-pointer items-center justify-center text-[13px] leading-none font-medium hover:bg-accent first:rounded-s-[9px] last:rounded-e-[9px] @max-[660px]:h-10 @max-[660px]:min-w-10", eventCalendarPress)
const rowClass = "grid grid-cols-[var(--ec-columns)]"
const cardClass = cn(
  "block min-w-0 cursor-pointer overflow-hidden rounded-[var(--event-calendar-event-radius,6px)] text-start [--ec-c:var(--ec-color,var(--muted-foreground))]",
  "bg-[var(--ec-fill,var(--event-calendar-event-surface,var(--accent)))] hover:[--ec-mix:19%] dark:hover:[--ec-mix:28%]",
  /* Titles take a deep shade of the event's own hue. */
  "text-[color:color-mix(in_oklab,var(--ec-c)_var(--ec-tone),var(--event-calendar-ink,var(--foreground)))]",
  /* Selected: the solid category colour with white text. */
  "aria-pressed:bg-[var(--ec-c)] aria-pressed:text-white aria-pressed:before:bg-white/75",
  /* A removal waiting for its answer: the event dims in place, its stripe untouched. */
  "data-pending-delete:opacity-45",
  "data-dragging:opacity-40 data-editing:opacity-45 data-[status=pending]:opacity-60 data-[status=failed]:ring-1 data-[status=failed]:ring-inset data-[status=failed]:ring-destructive",
  /* The lifted copy that follows the pointer. */
  "data-drag-preview:cursor-grabbing data-drag-preview:shadow-[0_14px_30px_-10px_rgb(0_0_0/0.4),0_3px_8px_-2px_rgb(0_0_0/0.16)] data-drag-preview:[scale:calc(1.015+0.01*var(--kf-flourish,1))]",
  "data-drag-preview:data-[invalid=true]:ring-2 data-drag-preview:data-[invalid=true]:ring-destructive",
  eventCalendarPress,
)
/* The thin colour stripe inside a timed or agenda event. */
/* 3px in, 3px wide, then 8px to the text; the same inset on every timed and agenda event. */
const stripe = "relative ps-[14px] before:absolute before:inset-y-1 before:start-[3px] before:w-[3px] before:rounded-full before:bg-[var(--ec-c)]"
function controlStyle(style: Style): Style { return style }

function Card({ item, cell, state }: { item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState }) {
  const timed = item.top !== undefined
  const span = item.span !== undefined
  const agenda = !cell
  const month = state.view === "month"
  /* A timed event inside a month cell reads as a dot, its start and its title, with no fill. */
  const dot = span && month && !item.event.allDay && (item.span ?? 1) === 1 && !item.continuesBefore && !item.continuesAfter
  const minutes = item.event.allDay ? Infinity : (parseInstant(item.event.end) - parseInstant(item.event.start)) / 60_000
  const short = timed && minutes <= 30
  const style = controlStyle({
    "--ec-color": item.color,
    "--ec-fill": item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) var(--ec-mix))" : undefined,
    "--ec-card-top": item.top === undefined ? undefined : `calc(${item.top} * var(--ec-step))`,
    "--ec-card-height": item.height === undefined ? undefined : `calc(${item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": item.offset === undefined ? "2px" : `calc(${item.offset}% + 2px)`,
    "--ec-card-width": item.width === undefined ? `calc(${item.span ?? 1} * 100% - 6px)` : `calc(${item.width}% - 8px)`,
    "--ec-card-lane": item.lane ?? 0,
  })
  const positioned = timed ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] @container/ev flex flex-col items-stretch justify-start pe-1.5 pt-1.5 pb-1 shadow-[0_0_0_1px_var(--event-calendar-surface,var(--background))]"
    : span ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
      : "w-full py-2 pe-3"
  const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
  const editable = cell && state.options.editable !== false && state.options.canEditEvent?.("resize", item.event) !== false
  const category = state.options.categories?.find((choice) => choice.id === item.event.categoryId)?.label
  return (
    <>
      <EventCalendarEvent
        value={item.key} eventId={item.event.id} cell={cell} aria-label={item.name}
        data-agent-hidden={state.options.agentEventLabel?.(item.event) === null ? "" : undefined}
        className={cn(cardClass, (timed || agenda) && stripe, positioned, "group",
          dot && "flex items-center gap-1 bg-transparent ps-1 text-[color:var(--event-calendar-ink,var(--foreground))] hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)] aria-pressed:bg-[var(--ec-c)]",
          item.continuesBefore && "rounded-s-none", item.continuesAfter && "rounded-e-none",
          span && month && "@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-c)]")}
        style={style}
      >
        {dot && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[var(--ec-c)] group-aria-pressed:bg-white @max-[660px]:hidden" />}
        {dot && <span dir="auto" className="shrink-0 text-[10.5px] tabular-nums opacity-70 @max-[660px]:sr-only">{item.time}</span>}
        {timed ? <TimedText item={item} short={short} /> : <>
          <span className={cn("block max-w-full min-w-0 truncate text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]",
            span && "text-[11px] leading-5", dot && "font-medium", agenda && "text-[13px]", span && month && "@max-[660px]:sr-only")}>{item.event.title}</span>
          {agenda && <span dir="auto" className="block min-w-0 truncate text-start text-[11px] leading-[1.3] tabular-nums opacity-75">
            {item.range}{category ? " · " + category : ""}
          </span>}
        </>}
      </EventCalendarEvent>
      {editable && (timed || (span && !dot)) && (
        <>
          {!item.continuesBefore && <EventCalendarResizeStart
            value={item.key + "/start"} eventId={item.event.id} cell={cell} style={style}
            className={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[var(--ec-card-top)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
              : "inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")}
          />}
          {!item.continuesAfter && <EventCalendarResizeEnd
            value={item.key + "/end"} eventId={item.event.id} cell={cell} style={style}
            className={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[calc(var(--ec-card-top)+var(--ec-card-height)-0.5rem)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
              : "inset-s-[calc(var(--ec-card-start)+var(--ec-card-width)-0.5rem)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")}
          />}
        </>
      )}
    </>
  )
}

/* A range may wrap at its dash, never inside "12:00 PM". */
function keepTimesWhole(range: string) {
  return range.split(/\s*([–-])\s*/).map((part) => part === "–" || part === "-" ? " " + part + " " : part.replace(/\s/g, "\u00a0")).join("")
}

/* A timed event's text, by the room inside it: the title on up to two lines over its range; under
   6rem one line of title over the start time; 30 minutes and shorter, one line of "Title · 9:30 AM".
   The time never clips; the title gives way first. */
function TimedText({ item, short }: { item: CalendarCard; short: boolean }) {
  if (short) return <span className="flex min-w-0 items-baseline gap-1">
    <span className="min-w-0 truncate text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]">{item.event.title}</span>
    <span dir="auto" className="shrink-0 text-[11px] leading-[1.3] whitespace-nowrap tabular-nums opacity-75"><span aria-hidden className="me-1">·</span>{item.time}</span>
  </span>
  return <span className="flex min-w-0 flex-col gap-px">
    <span className="min-w-0 line-clamp-2 text-[12px] leading-[1.25] font-semibold tracking-[-0.005em] break-words @max-[6rem]/ev:line-clamp-1 @max-[6rem]/ev:break-all">{item.event.title}</span>
    <span dir="auto" className="text-start text-[11px] leading-[1.3] tabular-nums opacity-75">
      <span className="@max-[6rem]/ev:hidden">{keepTimesWhole(item.range)}</span>
      <span className="hidden whitespace-nowrap @max-[6rem]/ev:inline">{item.time}</span>
    </span>
  </span>
}

/* The readout over a drag or keyboard move: the new range, then its length and how far it moved. */
function Readout({ ghost, className }: { ghost: Ghost; className?: string }) {
  return <span aria-hidden data-slot="event-calendar-readout" data-invalid={ghost.message ? "true" : "false"} className={cn(tagClass, className)}>
    <span dir="auto" className="text-start font-semibold tabular-nums">{ghost.readout.range}</span>
    <span dir="auto" className="text-start tabular-nums opacity-75">{ghost.message || ghost.readout.detail}</span>
  </span>
}

function ghostColor(state: EventCalendarState, ghost: Ghost) {
  return state.options.categories?.find((choice) => choice.id === ghost.after.categoryId)?.color
}

function Cells({ item, state, month, hour, ghost, anchor, weekendDay, bandStart }: {
  item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean; ghost: Ghost | null; anchor: boolean; weekendDay?: boolean; bandStart?: boolean
}) {
  const { value, row, col, date, instant, unavailable } = item
  const cell = { value, row, col, date, instant, unavailable }
  const more = month && item.more.length ? state.options.monthOverflow?.format(item.more.length, date) : undefined
  const color = ghost ? ghostColor(state, ghost) : undefined
  return (
    <EventCalendarCell
      {...cell} aria-label={item.label + (item.background ? " · " + item.background : "")}
      data-events={item.ids.length ? JSON.stringify(item.ids) : undefined}
      data-background={item.background} title={item.background}
      data-ghost={item.ghostCover ? "" : undefined}
      className={cn(
        "relative min-w-0 border-s outline-none hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_3%,transparent)] focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        rule, hour && "border-t", (unavailable || item.background) ? cn(offHours, hatch) : item.outside ? muted : weekendDay ? weekend : item.offHours && offHours,
        "aria-selected:bg-accent aria-disabled:cursor-not-allowed",
        /* A month or all-day landing: the covered days take a dashed outline. */
        "data-ghost:bg-[color-mix(in_oklab,var(--ec-ghost)_10%,transparent)] data-ghost:outline-dashed data-ghost:outline-[1.5px] data-ghost:-outline-offset-[3px] data-ghost:outline-[color-mix(in_oklab,var(--ec-ghost)_70%,transparent)]",
        ghost?.message && "data-ghost:outline-destructive",
      )}
      style={controlStyle({ "--ec-ghost": item.ghostCover || item.ghost ? color ?? "var(--event-calendar-ink,var(--foreground))" : undefined })}
    >
      {month && <EventCalendarDateButton value={date} aria-label={item.label} className={cn(
        "m-1 inline-grid size-6 place-items-center rounded-full text-[11.5px] font-medium tabular-nums hover:bg-accent",
        date === state.date && !item.today && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_9%,transparent)] font-semibold",
        item.today && "bg-[var(--ec-accent)] font-semibold text-white hover:bg-[var(--ec-accent)]",
        item.outside && !item.today && "opacity-50", eventCalendarPress,
      )}>{item.text}</EventCalendarDateButton>}
      {/* A background range names itself once, at its top. */}
      {bandStart && item.background && <span aria-hidden className="pointer-events-none absolute inset-x-1.5 top-0.5 truncate text-[10px] leading-3 font-medium text-muted-foreground">{item.background}</span>}
      {item.cards.map((card) => <Card key={card.key} item={card} cell={cell} state={state} />)}
      {item.more.length > 0 && <EventCalendarMore
        value={value + "/more"} date={date} ids={item.more}
        className={cn(
          "absolute z-20 rounded-[5px] px-1 text-[10.5px] leading-4 font-medium text-muted-foreground hover:bg-accent hover:text-foreground",
          month ? "inset-s-1 bottom-1" : "inset-e-1 bottom-0 border border-border bg-background shadow-xs",
          month && "@max-[660px]:leading-3", eventCalendarPress,
        )}
      >
        {more ? <bdi dir="ltr">{more.count}</bdi> : `+${item.more.length}`}
        <span className="max-sm:sr-only"> {more?.more ?? "more"}</span>
      </EventCalendarMore>}
      {item.ghost && <span aria-hidden data-slot="event-calendar-ghost" data-invalid={ghost?.message ? "true" : "false"}
        className={cn(
          "pointer-events-none absolute inset-s-[2px] z-[15] w-[calc(100%-8px)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed",
          "border-[color-mix(in_oklab,var(--ec-ghost)_75%,transparent)] bg-[color-mix(in_oklab,var(--ec-ghost)_9%,transparent)]",
          "data-[invalid=true]:border-destructive data-[invalid=true]:bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)]",
        )}
        style={{ top: `calc(${item.ghost.top} * var(--ec-step))`, height: `calc(${item.ghost.height} * var(--ec-step) - 2px)` }}
      >
        {/* At the edge that moves: above for a move or a new start, below for a new end and for keyboard moves,
            so the event being moved stays readable. */}
        {item.ghost.first && ghost && <Readout ghost={ghost} className={ghost.keyboard || ghost.mode === "end" || ghost.mode === "create" ? "inset-s-0 top-[calc(100%+5px)]" : "inset-s-0 bottom-[calc(100%+5px)]"} />}
      </span>}
      {anchor && ghost && !item.ghost && <Readout ghost={ghost} className="inset-e-1 top-1" />}
      {item.now !== undefined && <EventCalendarNow value={value + "/now"} position={item.now}
        className={cn(
          "pointer-events-none absolute inset-s-0 inset-e-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-[12] h-[1.5px] -translate-y-1/2 bg-[var(--ec-accent)]",
          /* The keyframe diamond: the playhead on the day's timeline. */
          "before:absolute before:-start-[4.5px] before:top-1/2 before:size-2 before:-translate-y-1/2 before:rotate-45 before:rounded-[1.5px] before:bg-[var(--ec-accent)]",
        )}>
        <span className="sr-only">{item.nowLabel}</span>
      </EventCalendarNow>}
    </EventCalendarCell>
  )
}

function ScheduleGrid({ state, model }: { state: EventCalendarState; model: Model }) {
  const month = state.view === "month"
  const viewport = React.useRef<HTMLDivElement>(null)
  const remembered = React.useRef<Partial<Record<View, number>>>({})
  const { view } = state
  React.useLayoutEffect(() => {
    const element = viewport.current
    if (!element || !model.timed) return
    const initial = element.querySelector<HTMLElement>('[data-initial-time]')
    const header = element.querySelector<HTMLElement>('[data-grid-header]')
    const shelf = element.querySelector<HTMLElement>('[data-all-day-row]')
    if (initial) {
      // A few pixels of the hour above, so the first hour's label isn't cut by the header.
      const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0) - 10
      element.scrollTop = remembered.current[view] ?? top
    }
  }, [view, model.timed, model.scrollRow])
  if (!model.rows.length) return null
  return (
    <EventCalendarViewport ref={viewport}
      className={cn("relative min-w-0 flex-1 overflow-auto overscroll-contain", model.timed && "max-h-[42rem] @max-[660px]:max-h-[29rem]")}
      onScroll={(event) => { if (model.timed) remembered.current[view] = event.currentTarget.scrollTop }}
    >
      <EventCalendarGrid
        value={view} rows={model.rows.length} cols={model.columns} aria-label={model.heading}
        className="min-w-0"
        style={controlStyle({
          "--ec-columns": `${model.timed ? "3rem " : state.options.showWeekNumbers ? "1.65rem " : ""}repeat(${model.columns}, minmax(0, 1fr))`,
          "--ec-step": `calc(var(--event-calendar-hour-height,${state.options.density === "compact" ? 48 : 60}px) * ${model.snapMinutes / 60})`,
          "--ec-band-top": month ? "2rem" : "0.25rem",
          /* Room for every visible lane and the "+N more" under it. */
          "--ec-month-lanes": Math.max(2, state.options.monthEventLimit ?? state.options.eventLimit ?? 3),
          "--ec-all-day-height": `${Math.max(34, 8 + model.laneCount * 22)}px`,
        })}
      >
        <EventCalendarRow value="headers" data-grid-header className={cn(rowClass, "sticky top-0 z-30 border-b", surface, border)}>
          {model.timed && <EventCalendarTimeRail className="flex items-end justify-end px-1.5 pb-1.5 text-[10px] font-medium text-muted-foreground" title={state.timeZone}>
            <span aria-label={`Time zone ${state.timeZone}`}>{model.zoneLabel}</span>
          </EventCalendarTimeRail>}
          {month && state.options.showWeekNumbers && <span aria-hidden />}
          {model.headers.map((day) => <EventCalendarColumnHeader
            key={day.date} value={day.date} aria-label={model.timed ? day.label : day.weekday}
            className={cn("flex min-w-0 items-center gap-1.5 border-s px-2 text-[11px] font-medium text-muted-foreground", rule, model.timed ? "h-11" : "h-8 text-[10.5px] tracking-[0.04em] uppercase",
              day.weekend && weekend, day.today && "text-[color:var(--ec-accent)]")}
          >{day.weekday}{model.timed && <strong className={cn(
            "inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold tabular-nums text-[color:var(--event-calendar-ink,var(--foreground))]",
            day.today && "bg-[var(--ec-accent)] text-white",
            !day.today && day.date === state.date && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_8%,transparent)]",
          )}>{day.number}</strong>}</EventCalendarColumnHeader>)}
        </EventCalendarRow>
        {model.timed && <EventCalendarRow value="all-day" data-all-day-row className={cn(rowClass,
          "sticky top-11 z-20 h-[var(--ec-all-day-height)] border-b", surface, border)}>
          <EventCalendarTimeRail className="self-center pe-1.5 text-end text-[10px] leading-tight text-muted-foreground">All day</EventCalendarTimeRail>
          {/* Keyed by coordinate too: a day that moves to another column (compact Week) binds again. */}
          {model.rows[0].cells.map((item) => <Cells key={`${item.value}@${item.row}:${item.col}`} item={item} state={state} month={false}
            ghost={model.ghost} anchor={model.ghostAnchor === item.value} weekendDay={model.headers[item.col]?.weekend} />)}
        </EventCalendarRow>}
        <div key={state.sequence} role="presentation" data-period-motion={state.direction}>
          {model.rows.slice(model.timed ? 1 : 0).map((row, index) => {
            const now = model.timed ? row.cells.find((item) => item.now !== undefined) : undefined
            return <EventCalendarRow key={row.key} value={row.key}
              data-initial-time={model.timed && index === model.scrollRow ? "" : undefined}
              className={cn(rowClass, "relative", month ? "min-h-[calc(3.3rem+var(--ec-month-lanes)*1.34rem)] border-b last:border-b-0 @max-[660px]:min-h-14" : "h-[var(--ec-step)]", month ? rule : border)}
            >
              {/* The time now, faint across every other day. */}
              {now && <span aria-hidden className="pointer-events-none absolute inset-e-0 inset-s-[3rem] z-[11] h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--ec-accent)_38%,transparent)]"
                style={{ top: `calc(${now.now} * var(--ec-step))` }} />}
              {model.timed && <EventCalendarTimeRail className="relative min-w-0 tabular-nums text-muted-foreground">
                {/* "9 AM", centred on its rule; the first hour sits under the header, so it has none. */}
                {row.hourText && index > 0 ? <span dir="auto" className="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10.5px] leading-none font-medium">
                  {row.hourText.hour}{row.hourText.period && <span className="ms-0.5 text-[9px] tracking-[0.02em]">{row.hourText.period}</span>}
                </span> : row.label && !row.hourText && <span className="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10px] leading-none">{row.label}</span>}
                {now && <span aria-hidden dir="auto" className="absolute inset-e-0.5 z-20 -translate-y-1/2 rounded-full bg-[var(--ec-accent)] px-1 text-[9.5px] whitespace-nowrap leading-4 font-semibold text-white tabular-nums"
                  style={{ top: `calc(${now.now} * var(--ec-step))` }}>{now.nowLabel}</span>}
              </EventCalendarTimeRail>}
              {month && row.weekNumber !== undefined && <span aria-hidden className="p-1 text-[10px] text-muted-foreground">{row.weekNumber}</span>}
              {row.cells.map((item) => <Cells key={`${item.value}@${item.row}:${item.col}`} item={item} state={state} month={month} hour={row.hour}
                bandStart={Boolean(item.background) && model.rows[(model.timed ? 1 : 0) + index - 1]?.cells[item.col]?.background !== item.background}
                ghost={model.ghost} anchor={model.ghostAnchor === item.value} weekendDay={model.headers[item.col]?.weekend} />)}
            </EventCalendarRow>
          })}
        </div>
      </EventCalendarGrid>
    </EventCalendarViewport>
  )
}

function Agenda({ state, model }: { state: EventCalendarState; model: Model }) {
  if (!model.agenda.length) return null
  return <EventCalendarAgenda className={cn("grid gap-5 p-4", state.view === "month" && "border-t", border)} data-period-motion={state.direction}>
    {model.agenda.map(({ day, cards }) => <EventCalendarAgendaGroup key={day.date} value={day.date} aria-label={day.label}
      className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 @max-[420px]:grid-cols-1">
      <h3 className="flex flex-col items-start gap-0.5 pt-1.5 text-[11px] leading-none font-medium text-muted-foreground uppercase tracking-[0.04em]">
        {day.weekday}
        <span className={cn("inline-grid h-7 min-w-7 place-items-center rounded-full px-1 text-[17px] font-semibold tracking-tight text-[color:var(--event-calendar-ink,var(--foreground))] tabular-nums normal-case",
          day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
        <span className="sr-only">{day.label}</span>
      </h3>
      {cards.length ? <EventCalendarAgendaList value={day.date} className="grid gap-1.5">
        {cards.map((item) => <EventCalendarAgendaItem key={item.key} value={item.key}><Card item={item} state={state} /></EventCalendarAgendaItem>)}
      </EventCalendarAgendaList> : <EventCalendarEmpty className="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>}
    </EventCalendarAgendaGroup>)}
  </EventCalendarAgenda>
}

/* Twelve small months: weekday initials, the days, today's red disc and a dot per event. */
function Year({ model }: { model: Model }) {
  return <div className="grid grid-cols-4 gap-x-6 gap-y-5 p-4 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
    {model.groups.map(({ month, label, days, columns }) => (
      <section key={month} aria-label={label} className="min-w-0">
        <h3 className={cn("mb-1.5 px-1 text-[13px] font-semibold tracking-tight", month.slice(0, 7) === model.todayDate.slice(0, 7) && "text-[color:var(--ec-accent)]")}>{label}</h3>
        <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>
          {model.weekdays.slice(0, columns).map((weekday) => <abbr key={weekday.date} title={weekday.label}
            className="grid h-5 place-items-center text-[9.5px] font-medium text-muted-foreground no-underline">{weekday.narrow}</abbr>)}
          {days.map(({ day, count, dots }) => day.date.slice(0, 7) !== month.slice(0, 7)
            ? <span key={day.date} aria-hidden />
            : <EventCalendarDayButton key={day.date} value={day.date}
              aria-label={`${day.label}, ${count} ${count === 1 ? "event" : "events"}`}
              className={cn("group/day relative grid h-8 place-items-center rounded-md text-[11.5px] tabular-nums hover:bg-accent", eventCalendarPress,
                day.weekend && "text-muted-foreground", count > 0 && "font-semibold text-[color:var(--event-calendar-ink,var(--foreground))]")}
            >
              <span className={cn("-mt-1.5 grid size-[1.375rem] place-items-center rounded-full", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
              {dots.length > 0 && <span aria-hidden className="absolute bottom-1 flex gap-[2px]">
                {dots.map((color, index) => <span key={index} className="size-[3px] rounded-full bg-[var(--ec-dot)]"
                  style={controlStyle({ "--ec-dot": color || "var(--muted-foreground)" })} />)}
              </span>}
            </EventCalendarDayButton>)}
        </div>
      </section>
    ))}
  </div>
}

function Editor({ state, editorFields }: { state: EventCalendarState; editorFields?: (draft: EventInput) => React.ReactNode }) {
  if (state.overlay?.kind !== "editor") return null
  return <EventForm key={state.overlay.editor.id ?? "new"} state={state} draft={state.overlay.editor.draft} editorFields={editorFields} />
}

type Choice = { id: string; label: string }

/* A Keyframery Select that submits under `name`, with "Unassigned" as its empty choice. */
function ChoiceSelect({ name, label, choices, defaultValue, placeholder = "Unassigned" }: {
  name: string; label: string; choices: readonly Choice[]; defaultValue?: string; placeholder?: string
}) {
  const items = choices.map((choice) => ({ value: choice.id, label: choice.label }))
  return <Select<string> name={name} items={items} defaultValue={defaultValue || null} placeholder={placeholder}>
    <SelectTrigger aria-label={label} className="w-full"><SelectValue /></SelectTrigger>
    <SelectContent>
      {items.map((item) => <SelectItem key={item.value} value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
    </SelectContent>
  </Select>
}

const clocks = { h12: 12, h23: 24 } as const
/* Minutes between two local "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD") values, read as wall time. */
function wallMinutes(start: string, end: string) {
  const read = (value: string) => Date.parse((value.length === 10 ? value + "T00:00" : value) + ":00Z")
  return (read(end) - read(start)) / 60_000
}

function EventForm({ state, draft, editorFields }: { state: EventCalendarState; draft: EventInput; editorFields?: (draft: EventInput) => React.ReactNode }) {
  const initial = editorValues(draft, state.timeZone)
  const [allDay, setAllDay] = React.useState(draft.allDay)
  const [start, setStart] = React.useState(initial.start)
  const [end, setEnd] = React.useState(initial.end)
  const locale = state.options.locale ?? state.inheritedLocale
  const hourCycle = state.options.hourCycle && state.options.hourCycle !== "locale" ? clocks[state.options.hourCycle] : undefined
  const id = React.useId()
  function toggle(value: boolean) {
    setStart((date) => value ? date.slice(0, 10) : date.slice(0, 10) + "T09:00")
    setEnd((date) => value ? date.slice(0, 10) : date.slice(0, 10) + "T09:30")
    setAllDay(value)
  }
  const length = wallMinutes(start, end)
  const endpoints = [{ name: "start", label: "Starts", value: start, set: setStart }, { name: "end", label: "Ends", value: end, set: setEnd }] as const
  const calendars = state.options.calendars ?? []
  const categories = state.options.categories ?? []
  const keep = (choices: readonly Choice[], value?: string) => value && !choices.some((choice) => choice.id === value) ? [...choices, { id: value, label: value }] : choices
  return (
    <EventCalendarEditor>
      <form className="grid gap-4 text-[13px]" onSubmit={(event) => {
        event.preventDefault()
        const data = readEditor(new FormData(event.currentTarget), draft, state.timeZone)
        if (typeof data === "string") state.api.report(data)
        else state.api.save(data, event.nativeEvent)
      }}>
        <label className="grid gap-1.5 font-medium">Title<Input name="title" required defaultValue={draft.title} /></label>
        <div className="grid gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={id + "-all-day"} className="font-medium">All day</label>
            <Switch id={id + "-all-day"} name="allDay" checked={allDay} onCheckedChange={(checked) => toggle(checked)} />
          </div>
          {endpoints.map(({ name, label, value, set }) => {
            const choices = allDay ? [] : editorInstants(value, state.timeZone)
            const date = value.slice(0, 10)
            const time = value.slice(11, 16)
            return <div key={name} className="grid gap-1.5">
              <div className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 @max-[420px]:grid-cols-[3.25rem_minmax(0,1fr)]">
                <span id={`${id}-${name}`} className="font-medium">{label}</span>
                <DatePicker value={date} locale={locale} onValueChange={(next) => { if (typeof next === "string") set(allDay ? next : `${next}T${time || "09:00"}`) }}>
                  <DatePickerField aria-labelledby={`${id}-${name}`}><DatePickerInput aria-label={`${label} date`} /><DatePickerTrigger /></DatePickerField>
                  <DatePickerContent />
                </DatePicker>
                {!allDay && <TimeInput aria-label={`${label} time`} value={time || null} locale={locale} hourCycle={hourCycle}
                  className="@max-[420px]:col-start-2"
                  onValueChange={(next) => { if (next) set(`${date}T${next.slice(0, 5)}`) }} />}
              </div>
              <input type="hidden" name={name} value={value} />
              {choices.length > 1 && <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2">
                <span className="text-xs text-muted-foreground">Offset</span>
                <Select<string> key={value} name={name + "Choice"} defaultValue={initial[name === "start" ? "startChoice" : "endChoice"] || null} placeholder="Choose offset"
                  items={choices.map((timestamp) => ({ value: new Date(timestamp).toISOString(), label: formatClock(timestamp, state.timeZone, locale, state.options.hourCycle, true) }))}>
                  <SelectTrigger aria-label={`${label} offset`} className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{choices.map((timestamp) => <SelectItem key={timestamp} value={new Date(timestamp).toISOString()}>
                    <SelectItemText>{formatClock(timestamp, state.timeZone, locale, state.options.hourCycle, true)}</SelectItemText><SelectItemIndicator /></SelectItem>)}
                  </SelectContent>
                </Select>
              </div>}
            </div>
          })}
          <p aria-live="polite" className={cn("ps-[3.75rem] text-xs tabular-nums text-muted-foreground", length <= 0 && "text-destructive")}>
            <span dir="auto">{length > 0 ? formatDuration(length * 60_000, locale) : "Ends before it starts"}</span>
          </p>
        </div>
        {(calendars.length > 0 || categories.length > 0 || draft.calendarId || draft.categoryId) && <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
          {([{ name: "calendarId", label: "Calendar", choices: keep(calendars, draft.calendarId) }, { name: "categoryId", label: "Category", choices: keep(categories, draft.categoryId) }] as const).map(({ name, label, choices }) => (
            <div key={name} className="grid gap-1.5"><span className="font-medium">{label}</span>
              <ChoiceSelect name={name} label={label} choices={choices} defaultValue={draft[name]} />
            </div>
          ))}
        </div>}
        <div data-agent-hidden className="grid gap-2.5">
          <label className="grid gap-1.5 font-medium">Location<Input name="location" defaultValue={draft.location} /></label>
          <label className="grid gap-1.5 font-medium">Event link<Input name="url" type="url" defaultValue={draft.url} /></label>
          <label className="grid gap-1.5 font-medium">Notes<Textarea name="description" defaultValue={draft.description} className="min-h-16" /></label>
          {editorFields?.(draft)}
        </div>
        {draft.occurrence && <p className="text-xs text-muted-foreground">This event only</p>}
        {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
        <div className="flex justify-end gap-2">
          <DialogClose className={keyClass}>Cancel</DialogClose>
          <Button type="submit" variant="primary">Save event</Button>
        </div>
      </form>
    </EventCalendarEditor>
  )
}

/* "Thu, 9:30 – 10:30 AM", or the dates of an all-day event. */
function when(event: NonNullable<Model["overlayEvent"]>, zone: string, locale: string, hourCycle: EventCalendarOptions["hourCycle"]) {
  if (!event.allDay) return formatRange(parseInstant(event.start), parseInstant(event.end), zone, locale, hourCycle, true)
  return entryLabel({ ...event, title: "" }, zone, locale, hourCycle).replace(/ · $/, "").replace(/^ · /, "")
}

/* "Fri, Dec 4 · 11:30 AM – 12:30 PM", or "Thu, Dec 3 · All day": the day, then the time. */
function longWhen(event: CalendarEvent, zone: string, locale: string, hourCycle: EventCalendarOptions["hourCycle"]) {
  const day = (date: string) => new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(date + "T12:00:00Z"))
  if (event.allDay) {
    const last = addDaysIso(event.end, -1)
    return (last > event.start ? `${day(event.start)} – ${day(last)}` : day(event.start)) + " · All day"
  }
  const start = parseInstant(event.start)
  const end = parseInstant(event.end)
  const range = formatRange(start, end, zone, locale, hourCycle)
  return civilAt(start, zone) === civilAt(Math.max(start, end - 1), zone) ? `${day(civilAt(start, zone))} · ${range}` : range
}
function addDaysIso(date: string, days: number) {
  const next = new Date(date + "T00:00:00Z")
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

type DetailsHeading = (props: { id?: string; className: string; children: React.ReactNode }) => React.ReactNode

/* Colour and title, the time, the calendar and category, then what you can do. */
function Details({ state, model, Heading, onClose, inlineRemove = false }: {
  state: EventCalendarState; model: Model; Heading?: DetailsHeading; onClose?: () => void; inlineRemove?: boolean
}) {
  const event = model.overlayEvent
  if (!event) return null
  const input = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const href = safeLink(event.url)
  const editable = state.options.editable !== false
  const category = state.options.categories?.find((item) => item.id === event.categoryId)
  const calendar = state.options.calendars?.find((item) => item.id === event.calendarId)
  const color = category?.color ?? calendar?.color
  const status = state.options.eventStatuses?.[event.id]
  const sourceZone = !event.allDay && event.timeZone && event.timeZone !== state.timeZone ? event.timeZone : undefined
  return <EventCalendarDetails className="grid gap-3 text-[13px]" style={controlStyle({ "--ec-c": color || "var(--muted-foreground)" })}>
    {Heading && <div className="flex items-start gap-2.5">
      <span aria-hidden className="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]" />
      <Heading className="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{event.title}</Heading>
      {onClose && <button type="button" aria-label="Close event details" onClick={onClose} className={cn(
        "-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>}
    </div>}
    <div className={cn("grid gap-1", Heading && "ps-5")}>
      <p className="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{longWhen(event, state.timeZone, model.locale, state.options.hourCycle)}
        {!event.allDay && <span className="ms-1.5 text-xs font-normal text-muted-foreground">{model.zoneLabel}</span>}</p>
      {sourceZone && <p className="text-xs text-muted-foreground tabular-nums" dir="auto">
        {when(event, sourceZone, model.locale, state.options.hourCycle)} · {sourceZone.split("/").pop()?.replaceAll("_", " ")}</p>}
    </div>
    {(category || calendar) && <div className={cn("flex flex-wrap gap-1.5", Heading && "ps-5")}>
      {calendar && <span className="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground">{calendar.label}</span>}
      {category && <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--ec-c)_14%,transparent)] px-2.5 text-[11.5px] font-medium text-[color:color-mix(in_oklab,var(--ec-c)_60%,var(--foreground))]">
        <span aria-hidden className="size-1.5 rounded-full bg-[var(--ec-c)]" />{category.label}</span>}
    </div>}
    <div data-agent-hidden className={cn("grid gap-2 empty:hidden", Heading && "ps-5")}>
      {event.location && <p>{event.location}</p>}
      {event.description && <p className="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>}
      {event.guests?.length ? <ul className="grid gap-1">{event.guests.map((guest) => <li key={guest.id}>{guest.label}</li>)}</ul> : null}
      {href && <a href={href} className="underline underline-offset-2">Event link</a>}
    </div>
    {status && <EventCalendarStatus className="text-xs">{status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.")}</EventCalendarStatus>}
    {editable && <DetailsActions state={state} model={model} event={event} input={input} indent={Boolean(Heading)} inlineRemove={inlineRemove} />}
  </EventCalendarDetails>
}

/* Edit and Move stay one press away; the rarer actions sit in a menu, with Delete last. */
function DetailsActions({ state, model, event, input, indent, inlineRemove }: {
  state: EventCalendarState; model: Model; event: CalendarEvent; input: (nativeEvent: Event) => { reason: string; event: Event }
  indent: boolean; inlineRemove: boolean
}) {
  const more = React.useRef<HTMLButtonElement>(null)
  const can = (kind: Parameters<NonNullable<EventCalendarOptions["canEditEvent"]>>[0]) => state.options.canEditEvent?.(kind, event) !== false
  const series = Boolean(event.occurrence && state.options.onEditSeriesRequest)
  const hasMore = can("resize") || can("remove") || series
  const removing = state.overlay?.kind === "remove" && state.overlay.from === "details" ? state.overlay : null
  /* Under a heading, the actions start on the same edge as the time and chips. */
  return <div className={cn("flex flex-wrap items-center gap-2 border-t border-border pt-3", indent && "ms-5")}>
    {can("update") && <Button type="button" variant="primary" size="sm" onClick={() => state.api.edit(event.id)}>Edit</Button>}
    {can("move") && <Button type="button" size="sm" onClick={() => state.api.editOnGrid(event.id, "move")}>Move</Button>}
    {hasMore && <Menu>
      <MenuTrigger ref={more} aria-label={`More actions for ${event.title}`} className="ms-auto h-7 w-7 px-0"><span aria-hidden className="text-base leading-none">⋯</span></MenuTrigger>
      <MenuContent align="end" className="w-48">
        {can("resize") && <MenuItem value="start" onSelect={() => state.api.editOnGrid(event.id, "start")}>Change start</MenuItem>}
        {can("resize") && <MenuItem value="end" onSelect={() => state.api.editOnGrid(event.id, "end")}>Change end</MenuItem>}
        {series && <MenuItem value="series" onSelect={(select) => state.api.editSeries(event, input(select))}>Edit series</MenuItem>}
        {can("remove") && <><MenuSeparator /><MenuItem value="delete" className="text-destructive" onSelect={(select) => state.api.requestRemove(event, input(select), "details")}>Delete</MenuItem></>}
      </MenuContent>
    </Menu>}
    {removing && !inlineRemove && <RemoveConfirm state={state} model={model} anchor={more} returnTo={() => more.current}
      onCancel={() => requestAnimationFrame(() => more.current?.focus())} />}
  </div>
}

const scopes: { value: RemoveScope; label: string }[] = [
  { value: "this", label: "This event" }, { value: "following", label: "This and following" }, { value: "all", label: "All events" },
]

type Rectish = { getBoundingClientRect: () => DOMRect }

/* Where an anchored confirmation sits: under its anchor, end-aligned, above it when there's no room
   below, kept 8px inside the viewport. The arrow points back at the anchor's centre. */
function useAnchoredPlace(anchor: Rectish, content: React.RefObject<HTMLElement | null>, active: boolean) {
  const [place, setPlace] = React.useState<{ x: number; y: number; arrow: number; side: "top" | "bottom" } | null>(null)
  React.useLayoutEffect(() => {
    if (!active) return
    const measure = () => {
      const box = anchor.getBoundingClientRect()
      const panel = content.current
      if (!panel) return
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
      const rtl = getComputedStyle(panel).direction === "rtl"
      const below = box.bottom + 10 + height <= view.height - 8 || box.top - 10 - height < 8
      const ideal = rtl ? box.left : box.right - width
      const x = Math.min(Math.max(8, ideal), view.width - width - 8)
      const y = below ? box.bottom + 10 : box.top - 10 - height
      const arrow = Math.min(Math.max(14, box.left + box.width / 2 - x), width - 14)
      setPlace((last) => last && last.x === x && last.y === y && last.arrow === arrow ? last : { x, y, arrow, side: below ? "bottom" : "top" })
    }
    measure()
    const frame = requestAnimationFrame(measure)
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", measure, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", measure, true)
    }
  }, [anchor, content, active])
  return place
}

/* Asks before a removal, beside what asked for it: the details' menu, or the event itself; a sheet
   on phones. Cancel has focus, so Enter deletes only from the Delete key itself; Escape goes back. */
function RemoveConfirm({ state, model, anchor, onCancel, returnTo }: {
  state: EventCalendarState; model: Model; anchor: React.RefObject<HTMLElement | null> | Rectish; onCancel?: () => void
  returnTo?: () => HTMLElement | null | undefined
}) {
  const overlay = state.overlay?.kind === "remove" ? state.overlay : null
  const cancel = React.useRef<HTMLButtonElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  void model
  const target = React.useMemo<Rectish>(() => "current" in anchor
    ? { getBoundingClientRect: () => anchor.current?.getBoundingClientRect() ?? new DOMRect() } : anchor, [anchor])
  const sheet = state.compact
  const place = useAnchoredPlace(target, content, Boolean(overlay) && !sheet)
  if (!overlay) return null
  /* A task later, so the Escape that closes this has already passed the details under it. */
  const close = () => { setTimeout(() => { state.api.cancelRemove(); onCancel?.() }) }
  return <AlertDialog open onOpenChange={(open) => { if (!open) close() }}>
    <AlertDialogContent ref={content} initialFocus={() => cancel.current} finalFocus={returnTo ?? "none"} data-side={sheet ? undefined : place?.side}
      data-presentation={sheet ? "sheet" : "popover"}
      style={controlStyle({ "--ec-confirm-x": `${place?.x ?? -9999}px`, "--ec-confirm-y": `${place?.y ?? -9999}px`, "--ec-confirm-arrow": `${place?.arrow ?? 0}px` })}
      className={cn("overflow-visible rounded-[14px] p-4",
        sheet ? "inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-b-none pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))] after:absolute after:top-2 after:left-1/2 after:h-1 after:w-9 after:-translate-x-1/2 after:rounded-full after:bg-foreground/15"
          : "inset-auto start-auto m-0 w-[19rem] [left:var(--ec-confirm-x)] [top:var(--ec-confirm-y)] data-[side=bottom]:origin-top-right data-[side=top]:origin-bottom-right",
      )}>
      {!sheet && <span aria-hidden className={cn(
        "absolute left-[calc(var(--ec-confirm-arrow)-6px)] size-3 rotate-45 bg-[var(--alert-dialog-face,var(--popover))]",
        place?.side === "top" ? "-bottom-1.5 shadow-[1px_1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[1px_1px_0_0_rgb(255_255_255/0.08)]"
          : "-top-1.5 shadow-[-1px_-1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[-1px_-1px_0_0_rgb(255_255_255/0.08)]",
      )} />}
      <RemoveBody state={state} model={model} cancel={cancel} onCancel={close}
        Title={({ children }) => <AlertDialogTitle className="text-[14px] leading-5 break-words">{children}</AlertDialogTitle>}
        Description={({ children }) => <AlertDialogDescription className="mt-1 text-[12.5px] leading-[1.35] tabular-nums" dir="auto">{children}</AlertDialogDescription>} />
    </AlertDialogContent>
  </AlertDialog>
}

/* The question, the day and time, the series choice and the two keys, shared by every place that asks. */
function RemoveBody({ state, model, cancel, onCancel, Title, Description }: {
  state: EventCalendarState; model: Model; cancel: React.RefObject<HTMLButtonElement | null>; onCancel: () => void
  Title: (props: { children: React.ReactNode }) => React.ReactNode; Description: (props: { children: React.ReactNode }) => React.ReactNode
}) {
  const overlay = state.overlay?.kind === "remove" ? state.overlay : null
  if (!overlay) return null
  const event = overlay.event
  const time = longWhen(event, state.timeZone, model.locale, state.options.hourCycle)
  return <>
    <Title>Delete “{event.title}”?</Title>
    <Description>{time}</Description>
    {event.occurrence && <RadioGroup aria-label="Which events to delete" value={overlay.scope}
      onValueChange={(scope) => state.api.setRemoveScope(scope as RemoveScope)} className="mt-3 grid gap-1.5">
      {scopes.map((scope) => <label key={scope.value} className="flex cursor-pointer items-center gap-2.5 text-[13px] leading-5">
        <Radio value={scope.value} />{scope.label}
      </label>)}
    </RadioGroup>}
    {state.error && <p role="alert" className="mt-3 text-[12.5px] text-destructive">{state.error}</p>}
    <div className="mt-4 flex justify-end gap-2">
      <Button ref={cancel} type="button" size="md" onClick={onCancel}>Cancel</Button>
      <Button type="button" variant="primary" size="md" data-agent-confirm={`Remove ${event.title}, ${time}?`}
        style={controlStyle({ "--button-face": "var(--destructive)", "--button-ink": "white" })}
        onClick={(click) => state.api.confirmRemove({ reason: "remove-confirm", event: click.nativeEvent })}>Delete event</Button>
    </div>
  </>
}

/* On a phone the question takes the details' place in the same sheet; Cancel brings the details back. */
function SheetRemove({ state, model }: { state: EventCalendarState; model: Model }) {
  const cancel = React.useRef<HTMLButtonElement>(null)
  const id = React.useId()
  React.useEffect(() => { const frame = requestAnimationFrame(() => cancel.current?.focus()); return () => cancelAnimationFrame(frame) }, [])
  return <div role="alertdialog" aria-modal="true" aria-labelledby={id + "-title"} aria-describedby={id + "-time"} data-ec-swap="">
    <RemoveBody state={state} model={model} cancel={cancel} onCancel={() => {
      const sheet = cancel.current?.closest<HTMLElement>('[data-slot="popover-content"]')
      state.api.cancelRemove()
      requestAnimationFrame(() => sheet?.querySelector<HTMLElement>('[aria-label^="More actions"]')?.focus())
    }}
      Title={({ children }) => <h2 id={id + "-title"} className="text-[14px] leading-5 font-semibold tracking-tight break-words">{children}</h2>}
      Description={({ children }) => <p id={id + "-time"} className="mt-1 text-[12.5px] leading-[1.35] text-muted-foreground tabular-nums" dir="auto">{children}</p>} />
  </div>
}

/* Points a popover at an event's card, read on every check, so it follows the grid as it scrolls. */
function useEventAnchor(frame: React.RefObject<HTMLElement | null>, id: string | undefined) {
  return React.useMemo(() => ({
    getBoundingClientRect: () => {
      const card = Array.from(frame.current?.querySelectorAll<HTMLElement>('[data-slot="event-calendar-event"]') ?? [])
        .find((element) => element.dataset.eventId === id)
      return card?.getBoundingClientRect() ?? frame.current?.getBoundingClientRect() ?? new DOMRect()
    },
  }), [frame, id])
}

/* The details float beside the event, on whichever side has room, so the week keeps its width. */
function DetailsPopover({ state, model, frame }: { state: EventCalendarState; model: Model; frame: React.RefObject<HTMLElement | null> }) {
  const anchor = useEventAnchor(frame, model.overlayEvent?.id)
  const current = React.useRef(state.overlay)
  current.current = state.overlay
  /* Focus that drops to the page because a confirmation above closed is not the reader leaving. */
  const asking = state.compact && state.overlay?.kind === "remove" && state.overlay.from === "details"
  /* The calendar opens the details itself, so it moves focus into them once they show; Escape brings it back. */
  const box = React.useRef<HTMLDivElement>(null)
  const shown = model.overlayEvent?.id
  React.useEffect(() => {
    /* Only once it can take focus: focusing it while it is still placed out of sight drops focus to the page. */
    let frame = 0, tries = 0
    const focusIn = () => {
      const dialog = box.current?.closest<HTMLElement>('[role="dialog"]')
      if (!dialog || dialog.contains(document.activeElement)) return
      if (dialog.checkVisibility({ visibilityProperty: true })) dialog.focus({ preventScroll: true })
      else if (++tries < 30) frame = requestAnimationFrame(focusIn)
    }
    frame = requestAnimationFrame(focusIn)
    return () => cancelAnimationFrame(frame)
  }, [shown])
  const close = (reason?: string) => {
    const now = current.current
    const lost = reason === "focus-out" && (!document.activeElement || document.activeElement === document.body)
    if (now?.kind === "remove" && now.from === "details" && state.compact) { if (reason !== "focus-out") state.api.cancelRemove() }
    else if (now?.kind === "details" && !lost) state.api.setOverlay(null)
  }
  return <Popover open presentation={state.compact ? "sheet" : "popover"}
    onOpenChange={(open, details) => { if (!open) close((details as { reason?: string } | undefined)?.reason) }}>
    <PopoverContent anchor={anchor} side="end" align="start" sideOffset={10} initialFocus="content"
      className="w-[18.5rem] p-4 data-[presentation=sheet]:px-4">
      {asking ? <SheetRemove state={state} model={model} /> : <div key="details" ref={box} data-ec-swap={state.compact ? "" : undefined}>
        <Details state={state} model={model} onClose={() => state.api.setOverlay(null)} inlineRemove={state.compact}
          Heading={({ className, children }) => <PopoverTitle className={className}>{children}</PopoverTitle>} />
      </div>}
    </PopoverContent>
  </Popover>
}

/* The calendar opens these popovers itself, so move focus in once they show: to the current day, or the first box. */
function FocusInside({ children }: { children: React.ReactNode }) {
  const box = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const find = (selector: string) => box.current?.querySelector<HTMLElement>(selector)
      ;(find('[data-slot="calendar-day"][tabindex="0"]') ?? find('[role="checkbox"]'))?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return <div ref={box} className="contents">{children}</div>
}

type Anchors = { date: React.RefObject<HTMLButtonElement | null>; filters: React.RefObject<HTMLButtonElement | null> }

/* A removal asked for on the event itself (the Delete key, or an agent) asks beside its card. */
function RemoveFromEvent({ state, model, frame }: { state: EventCalendarState; model: Model; frame: React.RefObject<HTMLElement | null> }) {
  const anchor = useEventAnchor(frame, state.overlay?.kind === "remove" ? state.overlay.event.id : undefined)
  return <RemoveConfirm state={state} model={model} anchor={anchor} />
}

function Overlay({ state, model, editorFields, anchors, frame }: {
  state: EventCalendarState; model: Model; editorFields?: (draft: EventInput) => React.ReactNode; anchors: Anchors; frame: React.RefObject<HTMLElement | null>
}) {
  const overlay = state.overlay
  if (!overlay) return null
  const presentation = state.options.presentation
  const details = overlay.kind === "details" || overlay.kind === "remove" && overlay.from === "details"
  if (details && (!model.overlayEvent || presentation === "panel")) return null
  if (details && presentation !== "dialog") return <DetailsPopover state={state} model={model} frame={frame} />
  if (overlay.kind === "remove" && overlay.from === "event") return <RemoveFromEvent state={state} model={model} frame={frame} />
  const close = () => state.api.setOverlay(null)
  if (overlay.kind === "date" || overlay.kind === "filters") {
    const trigger = overlay.kind === "date" ? anchors.date : anchors.filters
    return <Popover open onOpenChange={(open) => { if (!open) close() }}>
      <PopoverContent anchor={{ getBoundingClientRect: () => trigger.current?.getBoundingClientRect() ?? new DOMRect() }} side="bottom" align="start"
        className={overlay.kind === "date" ? "w-auto p-2" : "w-60"}>
        <PopoverTitle className={overlay.kind === "date" ? "sr-only" : "text-[13px]"}>{overlay.kind === "date" ? "Go to date" : "Calendars"}</PopoverTitle>
        {overlay.kind === "date" ? <FocusInside><Calendar
          value={state.date} locale={model.locale} min={state.options.minDate} max={state.options.maxDate}
          weekStartsOn={calendarSettings(state.options, state.inheritedLocale).weekStartsOn}
          onValueChange={(date, details) => {
            if (typeof date === "string" && state.api.setDate(date, { reason: "date-select", event: details.event }).accepted) close()
          }}
        /></FocusInside> : <FocusInside><div className="grid gap-2.5 pt-1 text-[13px]">
          {state.options.calendars?.map((choice) => <label key={choice.id} className="flex cursor-pointer items-center gap-2.5">
            <Checkbox checked={state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)}
              onCheckedChange={(_, details) => state.api.toggleCalendar(choice.id, { reason: "filter-change", event: details.event })} />
            {choice.label}
          </label>)}
        </div></FocusInside>}
      </PopoverContent>
    </Popover>
  }
  const title = overlay.kind === "details" ? model.overlayEvent?.title
        : overlay.kind === "overflow" ? `Events on ${overlay.date}` : overlay.kind === "editor" && overlay.editor.id ? "Edit event" : "New event"
  return (
    <Dialog open onOpenChange={(open) => { if (!open && state.overlay?.kind !== "remove") close() }} modal={!details || state.compact || presentation === "dialog"}>
      <DialogContent className="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
        <DialogTitle>{title}</DialogTitle>
        {overlay.kind === "overflow" && <EventCalendarOverflow className="grid max-h-72 gap-1.5 overflow-y-auto">
          {model.overlayCards.map((item) => <Card key={item.key} item={item} state={state} />)}
        </EventCalendarOverflow>}
        {details && <Details state={state} model={model} />}
        {overlay.kind === "editor" && <Editor state={state} editorFields={editorFields} />}
      </DialogContent>
    </Dialog>
  )
}

/* "Event deleted · Undo" for six seconds after each removal; Undo puts it back where it was. */
function useRemovalToast(state: EventCalendarState) {
  const [toaster] = React.useState(() => createToaster({ duration: 6000 }))
  const shown = React.useRef<string | undefined>(undefined)
  const api = state.api
  const removal = state.removal
  React.useEffect(() => {
    if (!removal) return
    if (shown.current) toaster.dismiss(shown.current)
    const count = removal.events.length
    shown.current = toaster(count === 1 ? "Event deleted" : `${count} events deleted`, {
      action: { label: "Undo", onAction: () => { api.undoRemove({ reason: "remove-undo" }) } },
    })
  }, [removal, toaster, api])
  React.useEffect(() => () => toaster.dismiss(), [toaster])
  return toaster
}

function Content({ state, editorFields, events, eventFilter }: {
  state: EventCalendarState
  editorFields?: (draft: EventInput) => React.ReactNode
  events?: EventCalendarOptions["events"]
  eventFilter?: EventCalendarOptions["eventFilter"]
}) {
  const model = React.useMemo(() => calendarModel({
    ...state,
    events: events ?? state.events,
    options: { ...state.options, eventFilter },
  }), [state.options, state.date, state.view, state.compact, state.visibleRange, state.fetchRange, state.events,
    state.now, state.visibleCalendarIds, state.overlay, state.inheritedLocale, state.timeZone, state.dragPreview, state.keyboardEdit,
    events, eventFilter])
  const views = state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews
  const panel = state.options.presentation === "panel" && model.overlayEvent
  const anchors = { date: React.useRef<HTMLButtonElement>(null), filters: React.useRef<HTMLButtonElement>(null) }
  const frame = React.useRef<HTMLDivElement>(null)
  const toaster = useRemovalToast(state)
  return (
    <>
      <style href="kf-event-calendar" precedence="default">{eventCalendarMotion}</style>
      <EventCalendarToolbar className="grid gap-2.5 px-0.5 pb-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            {state.options.label && <p className="text-xs font-medium text-muted-foreground">{state.options.label}</p>}
            <div className="flex items-center gap-1">
              <EventCalendarHeading aria-label={model.heading} className="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
                <span aria-hidden dir="auto">{model.headingParts.main}{model.headingParts.year && <span className="ms-[0.3em] text-muted-foreground">{model.headingParts.year}</span>}</span>
              </EventCalendarHeading>
              <EventCalendarDateTrigger ref={anchors.date} className={cn("inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </EventCalendarDateTrigger>
            </div>
          </div>
          {model.ready && <EventCalendarCreate className={primary}><span aria-hidden className="text-base leading-3">+</span> New event</EventCalendarCreate>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
            <EventCalendarPrevious className={navKey}><span aria-hidden className="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
            <EventCalendarToday className={cn(navKey, "border-x border-border px-3")}>Today</EventCalendarToday>
            <EventCalendarNext className={navKey}><span aria-hidden className="text-base rtl:rotate-180">›</span></EventCalendarNext>
          </div>
          {Boolean(state.options.calendars?.length) && <EventCalendarFiltersTrigger ref={anchors.filters} className={keyClass}>Calendars</EventCalendarFiltersTrigger>}
          <EventCalendarViewTrigger className="ms-auto">
            <SegmentedControl aria-label="Calendar view" value={state.view} className="@max-[660px]:hidden"
              onValueChange={(view, details) => { if (view) state.api.setView(view as View, { reason: "view-select", event: details.event }) }}>
              {views.map((view) => <SegmentedControlItem key={view} value={view}>{view[0].toUpperCase() + view.slice(1)}</SegmentedControlItem>)}
            </SegmentedControl>
            <div className="hidden w-32 @max-[660px]:block">
              <Select<string> value={state.view} items={views.map((view) => ({ value: view, label: view[0].toUpperCase() + view.slice(1) }))}
                onValueChange={(view, details) => { if (view) state.api.setView(view as View, { reason: "view-select", event: details.event }) }}>
                <SelectTrigger aria-label="Calendar view" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{views.map((view) => <SelectItem key={view} value={view}><SelectItemText>{view[0].toUpperCase() + view.slice(1)}</SelectItemText><SelectItemIndicator /></SelectItem>)}</SelectContent>
              </Select>
            </div>
          </EventCalendarViewTrigger>
        </div>
      </EventCalendarToolbar>
      <div ref={frame} className={cn("overflow-hidden rounded-xl border", border)}>
        {model.strip.length > 0 && <EventCalendarDayStrip className={cn("flex border-b", border)}>
          {model.strip.map((day) => <EventCalendarDayButton key={day.date} value={day.date}
            aria-label={day.label} className={cn("grid min-h-12 min-w-0 flex-1 place-items-center content-center gap-0.5 border-e text-[11px] last:border-e-0 aria-pressed:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)]", rule, day.weekend && weekend, eventCalendarPress)}>
            <span className={cn("text-[10px] font-medium text-muted-foreground", day.today && "text-[color:var(--ec-accent)]")}>{day.weekday}</span>
            <strong className={cn("inline-grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</strong>
          </EventCalendarDayButton>)}
        </EventCalendarDayStrip>}
        <div className="flex min-w-0 @max-[660px]:flex-col">
          <div className="min-w-0 flex-1">
            {model.invalidZone && <EventCalendarStatus className="p-4">Choose a supported IANA time zone.</EventCalendarStatus>}
            {!model.ready && !model.invalidZone && <EventCalendarStatus className="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>}
            <ScheduleGrid state={state} model={model} />
            <Agenda state={state} model={model} />
            {state.view === "year" && <Year model={model} />}
          </div>
          {panel && <aside aria-label={model.overlayEvent?.title} className={cn(
            "w-60 shrink-0 border-s bg-muted/30 p-4 @max-[660px]:w-full @max-[660px]:border-s-0 @max-[660px]:border-t", border,
          )}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{model.overlayEvent?.title}</h3>
              <button type="button" className={keyClass} aria-label="Close event details" onClick={() => state.api.setOverlay(null)}>×</button>
            </div>
            <Details state={state} model={model} />
          </aside>}
        </div>
      </div>
      {state.options.busy && <EventCalendarStatus className="px-2 pt-2 text-xs text-muted-foreground">Loading events…</EventCalendarStatus>}
      {model.invalidCount > 0 && <EventCalendarStatus className="px-2 pt-2 text-xs text-destructive">{model.invalidCount} invalid event records.</EventCalendarStatus>}
      {state.error && state.overlay?.kind !== "editor" && state.overlay?.kind !== "remove" && <EventCalendarStatus className="px-2 pt-2 text-xs text-destructive">{state.error}</EventCalendarStatus>}
      {state.keyboardEdit && <p aria-hidden className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
        {[["Arrows", state.keyboardEdit.mode === "move" ? "move" : "resize"], ["Enter", "apply"], ["Esc", "cancel"]].map(([key, label]) => <span key={key} className="inline-flex items-center gap-1">
          <kbd className="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{key}</kbd>{label}</span>)}
      </p>}
      <EventCalendarPreview className="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
      <Overlay state={state} model={model} editorFields={editorFields} anchors={anchors} frame={frame} />
      <ToastRegion toaster={toaster} side="bottom" align="end" aria-label="Calendar notifications" />
    </>
  )
}

export type EventCalendarProps = React.ComponentProps<typeof EventCalendarRoot> & SpeedProps & {
  editorFields?: (draft: EventInput) => React.ReactNode
}

export function EventCalendar({ speed, className, children, editorFields, ...props }: EventCalendarProps) {
  const base = cn("@container min-w-0 w-full font-sans text-[13px]", accentDefaults, surface)
  return (
    <Speed speed={speed}>
      <EventCalendarRoot
        {...props}
        className={typeof className === "function" ? (state) => cn(base, className(state)) : cn(base, className)}
      >
        {children ?? ((state) => <Content state={state} editorFields={editorFields} events={props.events} eventFilter={props.eventFilter} />)}
      </EventCalendarRoot>
    </Speed>
  )
}
