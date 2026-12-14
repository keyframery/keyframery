import { omit, For, onCleanup, createSignal, createEffect, createUniqueId } from "solid-js"
import { type JSX, type ComponentProps } from "@solidjs/web"
import { derive, cell, type RefObject } from "./lib/complex"
import { type SpeedProps, Speed } from "./lib/speed"

export * from "./lib/event-calendar-parts"
export type { CalendarEvent, Mutation } from "../../src/components/core/event-calendar-layout"
export type { EventStatus } from "../../src/components/core/event-calendar-settings"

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

import {
  calendarSettings, calendarViews, entryLabel, type CalendarEvent, type EventCalendarOptions, type RemoveScope, type EventCalendarState, type EventInput, type ScheduleCell, type View,
} from "../../src/components/core/event-calendar"
import { civilAt, formatClock, formatDuration, formatRange, parseInstant, safeLink } from "../../src/components/core/event-calendar-date"
import {
  calendarModel, editorInstants, editorValues, readEditor, type CalendarCard, type CalendarCell, type Ghost,
} from "../../src/components/core/event-calendar-model"
import {
  EventCalendarRoot, EventCalendarToolbar, EventCalendarHeading, EventCalendarPrevious, EventCalendarNext,
  EventCalendarToday, EventCalendarDateTrigger, EventCalendarViewTrigger, EventCalendarFiltersTrigger, EventCalendarCreate,
  EventCalendarViewport, EventCalendarDayStrip, EventCalendarDayButton, EventCalendarTimeRail, EventCalendarGrid,
  EventCalendarRow, EventCalendarColumnHeader, EventCalendarCell, EventCalendarDateButton, EventCalendarEvent,
  EventCalendarResizeStart, EventCalendarResizeEnd, EventCalendarMore, EventCalendarNow, EventCalendarPreview,
  EventCalendarAgenda, EventCalendarAgendaGroup, EventCalendarAgendaList, EventCalendarAgendaItem, EventCalendarDetails,
  EventCalendarOverflow, EventCalendarEditor, EventCalendarEmpty, EventCalendarStatus, eventCalendarMotion, eventCalendarPress,
} from "./lib/event-calendar-parts"
import { Button } from "./button"
import { Calendar } from "./calendar"
import { Checkbox } from "./checkbox"
import { DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "./date-picker"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "./dialog"
import { Input } from "./input"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu"
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "./alert-dialog"
import { Popover, PopoverContent, PopoverTitle } from "./popover"
import { Radio, RadioGroup } from "./radio"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "./select"
import { Switch } from "./switch"
import { Textarea } from "./textarea"
import { TimeInput } from "./time-input"
import { createToaster, ToastRegion } from "./toast"
import { cn, withClass } from "./lib/utils"

type Model = ReturnType<typeof calendarModel>
type Style = JSX.CSSProperties & Record<`--${string}`, string | number | undefined>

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

function Card(input: { item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState }) {
  const timed = input.item.top !== undefined
  const span = input.item.span !== undefined
  const agenda = !input.cell
  const month = () => input.state.view === "month"
  /* A timed event inside a month cell reads as a dot, its start and its title, with no fill. */
  const dot = () => span && month() && !input.item.event.allDay && (input.item.span ?? 1) === 1 && !input.item.continuesBefore && !input.item.continuesAfter
  const minutes = input.item.event.allDay ? Infinity : (parseInstant(input.item.event.end) - parseInstant(input.item.event.start)) / 60_000
  const short = timed && minutes <= 30
  const style = controlStyle({
    "--ec-color": input.item.color,
    "--ec-fill": input.item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) var(--ec-mix))" : undefined,
    "--ec-card-top": input.item.top === undefined ? undefined : `calc(${input.item.top} * var(--ec-step))`,
    "--ec-card-height": input.item.height === undefined ? undefined : `calc(${input.item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": input.item.offset === undefined ? "2px" : `calc(${input.item.offset}% + 2px)`,
    "--ec-card-width": input.item.width === undefined ? `calc(${input.item.span ?? 1} * 100% - 6px)` : `calc(${input.item.width}% - 8px)`,
    "--ec-card-lane": input.item.lane ?? 0,
  })
  const positioned = timed ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] @container/ev flex flex-col items-stretch justify-start pe-1.5 pt-1.5 pb-1 shadow-[0_0_0_1px_var(--event-calendar-surface,var(--background))]"
    : span ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
      : "w-full py-2 pe-3"
  const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
  const editable = () => input.cell && input.state.options.editable !== false && input.state.options.canEditEvent?.("resize", input.item.event) !== false
  const category = () => input.state.options.categories?.find((choice) => choice.id === input.item.event.categoryId)?.label
  return (
    <>
      <EventCalendarEvent
        value={input.item.key} eventId={input.item.event.id} cell={input.cell} aria-label={input.item.name}
        data-agent-hidden={input.state.options.agentEventLabel?.(input.item.event) === null ? "" : undefined}
        class={cn(cardClass, (timed || agenda) && stripe, positioned, "group",
          dot() && "flex items-center gap-1 bg-transparent ps-1 text-[color:var(--event-calendar-ink,var(--foreground))] hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)] aria-pressed:bg-[var(--ec-c)]",
          input.item.continuesBefore && "rounded-s-none", input.item.continuesAfter && "rounded-e-none",
          span && month() && "@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-c)]")}
        style={style}
      >
        {dot() && <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-[var(--ec-c)] group-aria-pressed:bg-white @max-[660px]:hidden" />}
        {dot() && <span dir="auto" class="shrink-0 text-[10.5px] tabular-nums opacity-70 @max-[660px]:sr-only">{input.item.time}</span>}
        {timed ? <TimedText item={input.item} short={short} /> : <>
          <span class={cn("block max-w-full min-w-0 truncate text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]",
            span && "text-[11px] leading-5", dot() && "font-medium", agenda && "text-[13px]", span && month() && "@max-[660px]:sr-only")}>{input.item.event.title}</span>
          {agenda && <span dir="auto" class="block min-w-0 truncate text-start text-[11px] leading-[1.3] tabular-nums opacity-75">
            {input.item.range}{category() ? " · " + category() : ""}
          </span>}
        </>}
      </EventCalendarEvent>
      {input.cell && editable() && (timed || (span && !dot())) && (
        <>
          {!input.item.continuesBefore && <EventCalendarResizeStart
            value={input.item.key + "/start"} eventId={input.item.event.id} cell={input.cell} style={style}
            class={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[var(--ec-card-top)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
              : "inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")} />}
          {!input.item.continuesAfter && <EventCalendarResizeEnd
            value={input.item.key + "/end"} eventId={input.item.event.id} cell={input.cell} style={style}
            class={cn(grip, timed ? "inset-s-[calc(var(--ec-card-start)+20%)] top-[calc(var(--ec-card-top)+var(--ec-card-height)-0.5rem)] h-2 w-[min(30%,var(--ec-card-width))] cursor-ns-resize"
              : "inset-s-[calc(var(--ec-card-start)+var(--ec-card-width)-0.5rem)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-2 cursor-ew-resize")} />}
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
function TimedText(input: { item: CalendarCard; short: boolean }) {
  if (input.short) return <span class="flex min-w-0 items-baseline gap-1">
    <span class="min-w-0 truncate text-[12px] leading-[1.25] font-semibold tracking-[-0.005em]">{input.item.event.title}</span>
    <span dir="auto" class="shrink-0 text-[11px] leading-[1.3] whitespace-nowrap tabular-nums opacity-75"><span aria-hidden="true" class="me-1">·</span>{input.item.time}</span>
  </span>
  return <span class="flex min-w-0 flex-col gap-px">
    <span class="min-w-0 line-clamp-2 text-[12px] leading-[1.25] font-semibold tracking-[-0.005em] break-words @max-[6rem]/ev:line-clamp-1 @max-[6rem]/ev:break-all">{input.item.event.title}</span>
    <span dir="auto" class="text-start text-[11px] leading-[1.3] tabular-nums opacity-75">
      <span class="@max-[6rem]/ev:hidden">{keepTimesWhole(input.item.range)}</span>
      <span class="hidden whitespace-nowrap @max-[6rem]/ev:inline">{input.item.time}</span>
    </span>
  </span>
}

/* The readout over a drag or keyboard move: the new range, then its length and how far it moved. */
function Readout(input: { ghost: Ghost; class?: string }) {
  return <span aria-hidden="true" data-slot="event-calendar-readout" data-invalid={input.ghost.message ? "true" : "false"} class={cn(tagClass, input.class)}>
    <span dir="auto" class="text-start font-semibold tabular-nums">{input.ghost.readout.range}</span>
    <span dir="auto" class="text-start tabular-nums opacity-75">{input.ghost.message || input.ghost.readout.detail}</span>
  </span>
}

function ghostColor(state: EventCalendarState, ghost: Ghost) {
  return state.options.categories?.find((choice) => choice.id === ghost.after.categoryId)?.color
}

function Cells(input: {
  item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean; ghost: Ghost | null; anchor: boolean; weekendDay?: boolean; bandStart?: boolean
}) {
  const { value, row, col, date, instant, unavailable } = input.item
  const cell = { value, row, col, date, instant, unavailable }
  const more = () => input.month && input.item.more.length ? input.state.options.monthOverflow?.format(input.item.more.length, date) : undefined
  const color = () => input.ghost ? ghostColor(input.state, input.ghost) : undefined
  return (
    <EventCalendarCell
      {...cell} aria-label={input.item.label + (input.item.background ? " · " + input.item.background : "")}
      data-events={input.item.ids.length ? JSON.stringify(input.item.ids) : undefined}
      data-background={input.item.background} title={input.item.background}
      data-ghost={input.item.ghostCover ? "" : undefined}
      class={cn(
        "relative min-w-0 border-s outline-none hover:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_3%,transparent)] focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        rule, input.hour && "border-t", (unavailable || input.item.background) ? cn(offHours, hatch) : input.item.outside ? muted : input.weekendDay ? weekend : input.item.offHours && offHours,
        "aria-selected:bg-accent aria-disabled:cursor-not-allowed",
        /* A month or all-day landing: the covered days take a dashed outline. */
        "data-ghost:bg-[color-mix(in_oklab,var(--ec-ghost)_10%,transparent)] data-ghost:outline-dashed data-ghost:outline-[1.5px] data-ghost:-outline-offset-[3px] data-ghost:outline-[color-mix(in_oklab,var(--ec-ghost)_70%,transparent)]",
        input.ghost?.message && "data-ghost:outline-destructive",
      )}
      style={controlStyle({ "--ec-ghost": input.item.ghostCover || input.item.ghost ? color() ?? "var(--event-calendar-ink,var(--foreground))" : undefined })}
    >
      {input.month && <EventCalendarDateButton value={date} aria-label={input.item.label} class={cn(
        "m-1 inline-grid size-6 place-items-center rounded-full text-[11.5px] font-medium tabular-nums hover:bg-accent",
        date === input.state.date && !input.item.today && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_9%,transparent)] font-semibold",
        input.item.today && "bg-[var(--ec-accent)] font-semibold text-white hover:bg-[var(--ec-accent)]",
        input.item.outside && !input.item.today && "opacity-50", eventCalendarPress,
      )}>{input.item.text}</EventCalendarDateButton>}
      {/* A background range names itself once, at its top. */}
      {input.bandStart && input.item.background && <span aria-hidden="true" class="pointer-events-none absolute inset-x-1.5 top-0.5 truncate text-[10px] leading-3 font-medium text-muted-foreground">{input.item.background}</span>}
      {input.item.cards.map((card) => <Card item={card} cell={cell} state={input.state} />)}
      {input.item.more.length > 0 && <EventCalendarMore
        value={value + "/more"} date={date} ids={input.item.more}
        class={cn(
          "absolute z-20 rounded-[5px] px-1 text-[10.5px] leading-4 font-medium text-muted-foreground hover:bg-accent hover:text-foreground",
          input.month ? "inset-s-1 bottom-1" : "inset-e-1 bottom-0 border border-border bg-background shadow-xs",
          input.month && "@max-[660px]:leading-3", eventCalendarPress,
        )}
      >
        {more() ? <bdi dir="ltr">{more()?.count}</bdi> : `+${input.item.more.length}`}
        <span class="max-sm:sr-only"> {more()?.more ?? "more"}</span>
      </EventCalendarMore>}
      {input.item.ghost && <span aria-hidden="true" data-slot="event-calendar-ghost" data-invalid={input.ghost?.message ? "true" : "false"}
        class={cn(
          "pointer-events-none absolute inset-s-[2px] z-[15] w-[calc(100%-8px)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed",
          "border-[color-mix(in_oklab,var(--ec-ghost)_75%,transparent)] bg-[color-mix(in_oklab,var(--ec-ghost)_9%,transparent)]",
          "data-[invalid=true]:border-destructive data-[invalid=true]:bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)]",
        )}
        style={{ top: `calc(${input.item.ghost.top} * var(--ec-step))`, height: `calc(${input.item.ghost.height} * var(--ec-step) - 2px)` }}
      >
        {/* At the edge that moves: above for a move or a new start, below for a new end and for keyboard moves,
            so the event being moved stays readable. */}
        {input.item.ghost.first && input.ghost && <Readout ghost={input.ghost} class={input.ghost.keyboard || input.ghost.mode === "end" || input.ghost.mode === "create" ? "inset-s-0 top-[calc(100%+5px)]" : "inset-s-0 bottom-[calc(100%+5px)]"} />}
      </span>}
      {input.anchor && input.ghost && !input.item.ghost && <Readout ghost={input.ghost} class="inset-e-1 top-1" />}
      {input.item.now !== undefined && <EventCalendarNow value={value + "/now"} position={input.item.now}
        class={cn(
          "pointer-events-none absolute inset-s-0 inset-e-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-[12] h-[1.5px] -translate-y-1/2 bg-[var(--ec-accent)]",
          /* The keyframe diamond: the playhead on the day's timeline. */
          "before:absolute before:-start-[4.5px] before:top-1/2 before:size-2 before:-translate-y-1/2 before:rotate-45 before:rounded-[1.5px] before:bg-[var(--ec-accent)]",
        )}>
        <span class="sr-only">{input.item.nowLabel}</span>
      </EventCalendarNow>}
    </EventCalendarCell>
  )
}

function ScheduleGrid(input: { state: EventCalendarState; model: Model }) {
  const month = () => input.state.view === "month"
  const viewport = cell<HTMLDivElement | null>(null)
  const remembered = cell<Partial<Record<View, number>>>({})
  const view = () => input.state.view
  createEffect(() => [view(), input.model.timed, input.model.scrollRow] as const, ([active, timed]) => {
    const element = viewport.current
    if (!element || !timed) return
    const initial = element.querySelector<HTMLElement>('[data-initial-time]')
    const header = element.querySelector<HTMLElement>('[data-grid-header]')
    const shelf = element.querySelector<HTMLElement>('[data-all-day-row]')
    if (initial) {
      // A few pixels of the hour above, so the first hour's label isn't cut by the header.
      const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0) - 10
      element.scrollTop = remembered.current[active] ?? top
    }
  })
  return (
    <EventCalendarViewport ref={(el) => { viewport.current = el }}
      class={cn("relative min-w-0 flex-1 overflow-auto overscroll-contain", input.model.timed && "max-h-[42rem] @max-[660px]:max-h-[29rem]")}
      onScroll={(event) => { if (input.model.timed) remembered.current[view()] = event.currentTarget.scrollTop }}
    >
      <EventCalendarGrid
        value={view()} rows={input.model.rows.length} cols={input.model.columns} aria-label={input.model.heading}
        class="min-w-0"
        style={controlStyle({
          "--ec-columns": `${input.model.timed ? "3rem " : input.state.options.showWeekNumbers ? "1.65rem " : ""}repeat(${input.model.columns}, minmax(0, 1fr))`,
          "--ec-step": `calc(var(--event-calendar-hour-height,${input.state.options.density === "compact" ? 48 : 60}px) * ${input.model.snapMinutes / 60})`,
          "--ec-band-top": month() ? "2rem" : "0.25rem",
          /* Room for every visible lane and the "+N more" under it. */
          "--ec-month-lanes": Math.max(2, input.state.options.monthEventLimit ?? input.state.options.eventLimit ?? 3),
          "--ec-all-day-height": `${Math.max(34, 8 + input.model.laneCount * 22)}px`,
        })}
      >
        <EventCalendarRow value="headers" data-grid-header="true" class={cn(rowClass, "sticky top-0 z-30 border-b", surface, border)}>
          {input.model.timed && <EventCalendarTimeRail class="flex items-end justify-end px-1.5 pb-1.5 text-[10px] font-medium text-muted-foreground" title={input.state.timeZone}>
            <span aria-label={`Time zone ${input.state.timeZone}`}>{input.model.zoneLabel}</span>
          </EventCalendarTimeRail>}
          {month() && input.state.options.showWeekNumbers && <span aria-hidden="true" />}
          {input.model.headers.map((day) => <EventCalendarColumnHeader
             value={day.date} aria-label={input.model.timed ? day.label : day.weekday}
            class={cn("flex min-w-0 items-center gap-1.5 border-s px-2 text-[11px] font-medium text-muted-foreground", rule, input.model.timed ? "h-11" : "h-8 text-[10.5px] tracking-[0.04em] uppercase",
              day.weekend && weekend, day.today && "text-[color:var(--ec-accent)]")}
          >{day.weekday}{input.model.timed && <strong class={cn(
            "inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] font-semibold tabular-nums text-[color:var(--event-calendar-ink,var(--foreground))]",
            day.today && "bg-[var(--ec-accent)] text-white",
            !day.today && day.date === input.state.date && "bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_8%,transparent)]",
          )}>{day.number}</strong>}</EventCalendarColumnHeader>)}
        </EventCalendarRow>
        {input.model.timed && <EventCalendarRow value="all-day" data-all-day-row="true" class={cn(rowClass,
          "sticky top-11 z-20 h-[var(--ec-all-day-height)] border-b", surface, border)}>
          <EventCalendarTimeRail class="self-center pe-1.5 text-end text-[10px] leading-tight text-muted-foreground">All day</EventCalendarTimeRail>
          {/* Keyed by coordinate too: a day that moves to another column (compact Week) binds again. */}
          {input.model.rows[0].cells.map((item) => <Cells item={item} state={input.state} month={false}
            ghost={input.model.ghost} anchor={input.model.ghostAnchor === item.value} weekendDay={input.model.headers[item.col]?.weekend} />)}
        </EventCalendarRow>}
        <div role="presentation" data-period-motion={input.state.direction}>
          {input.model.rows.slice(input.model.timed ? 1 : 0).map((row, index) => {
            const now = input.model.timed ? row.cells.find((item) => item.now !== undefined) : undefined
            return <EventCalendarRow value={row.key}
              data-initial-time={input.model.timed && index === input.model.scrollRow ? "" : undefined}
              class={cn(rowClass, "relative", month() ? "min-h-[calc(3.3rem+var(--ec-month-lanes)*1.34rem)] border-b last:border-b-0 @max-[660px]:min-h-14" : "h-[var(--ec-step)]", month() ? rule : border)}
            >
              {/* The time now, faint across every other day. */}
              {now && <span aria-hidden="true" class="pointer-events-none absolute inset-e-0 inset-s-[3rem] z-[11] h-px -translate-y-1/2 bg-[color-mix(in_oklab,var(--ec-accent)_38%,transparent)]"
                style={{ top: `calc(${now.now} * var(--ec-step))` }} />}
              {input.model.timed && <EventCalendarTimeRail class="relative min-w-0 tabular-nums text-muted-foreground">
                {/* "9 AM", centred on its rule; the first hour sits under the header, so it has none. */}
                {row.hourText && index > 0 ? <span dir="auto" class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10.5px] leading-none font-medium">
                  {row.hourText.hour}{row.hourText.period && <span class="ms-0.5 text-[9px] tracking-[0.02em]">{row.hourText.period}</span>}
                </span> : row.label && !row.hourText && <span class="absolute inset-e-1.5 top-0 -translate-y-1/2 whitespace-nowrap text-[10px] leading-none">{row.label}</span>}
                {now && <span aria-hidden="true" dir="auto" class="absolute inset-e-0.5 z-20 -translate-y-1/2 rounded-full bg-[var(--ec-accent)] px-1 text-[9.5px] whitespace-nowrap leading-4 font-semibold text-white tabular-nums"
                  style={{ top: `calc(${now.now} * var(--ec-step))` }}>{now.nowLabel}</span>}
              </EventCalendarTimeRail>}
              {month() && row.weekNumber !== undefined && <span aria-hidden="true" class="p-1 text-[10px] text-muted-foreground">{row.weekNumber}</span>}
              {row.cells.map((item) => <Cells item={item} state={input.state} month={month()} hour={row.hour}
                bandStart={Boolean(item.background) && input.model.rows[(input.model.timed ? 1 : 0) + index - 1]?.cells[item.col]?.background !== item.background}
                ghost={input.model.ghost} anchor={input.model.ghostAnchor === item.value} weekendDay={input.model.headers[item.col]?.weekend} />)}
            </EventCalendarRow>
          })}
        </div>
      </EventCalendarGrid>
    </EventCalendarViewport>
  )
}

function Agenda(input: { state: EventCalendarState; model: Model }) {
  return <EventCalendarAgenda class={cn("grid gap-5 p-4", input.state.view === "month" && "border-t", border)} data-period-motion={input.state.direction}>
    {input.model.agenda.map(({ day, cards }) => <EventCalendarAgendaGroup value={day.date} aria-label={day.label}
      class="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 @max-[420px]:grid-cols-1">
      <h3 class="flex flex-col items-start gap-0.5 pt-1.5 text-[11px] leading-none font-medium text-muted-foreground uppercase tracking-[0.04em]">
        {day.weekday}
        <span class={cn("inline-grid h-7 min-w-7 place-items-center rounded-full px-1 text-[17px] font-semibold tracking-tight text-[color:var(--event-calendar-ink,var(--foreground))] tabular-nums normal-case",
          day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
        <span class="sr-only">{day.label}</span>
      </h3>
      {cards.length ? <EventCalendarAgendaList value={day.date} class="grid gap-1.5">
        {cards.map((item) => <EventCalendarAgendaItem value={item.key}><Card item={item} state={input.state} /></EventCalendarAgendaItem>)}
      </EventCalendarAgendaList> : <EventCalendarEmpty class="self-center border-b border-dashed border-border py-2.5 text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>}
    </EventCalendarAgendaGroup>)}
  </EventCalendarAgenda>
}

/* Twelve small months: weekday initials, the days, today's red disc and a dot per event. */
function Year(input: { model: Model }) {
  return <div class="grid grid-cols-4 gap-x-6 gap-y-5 p-4 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
    {input.model.groups.map(({ month, label, days, columns }) => (
      <section aria-label={label} class="min-w-0">
        <h3 class={cn("mb-1.5 px-1 text-[13px] font-semibold tracking-tight", month.slice(0, 7) === input.model.todayDate.slice(0, 7) && "text-[color:var(--ec-accent)]")}>{label}</h3>
        <div class="grid" style={{ "grid-template-columns": `repeat(${columns}, minmax(0,1fr))` }}>
          {input.model.weekdays.slice(0, columns).map((weekday) => <abbr title={weekday.label}
            class="grid h-5 place-items-center text-[9.5px] font-medium text-muted-foreground no-underline">{weekday.narrow}</abbr>)}
          {days.map(({ day, count, dots }) => day.date.slice(0, 7) !== month.slice(0, 7)
            ? <span aria-hidden="true" />
            : <EventCalendarDayButton value={day.date}
              aria-label={`${day.label}, ${count} ${count === 1 ? "event" : "events"}`}
              class={cn("group/day relative grid h-8 place-items-center rounded-md text-[11.5px] tabular-nums hover:bg-accent", eventCalendarPress,
                day.weekend && "text-muted-foreground", count > 0 && "font-semibold text-[color:var(--event-calendar-ink,var(--foreground))]")}
            >
              <span class={cn("-mt-1.5 grid size-[1.375rem] place-items-center rounded-full", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</span>
              {dots.length > 0 && <span aria-hidden="true" class="absolute bottom-1 flex gap-[2px]">
                {dots.map((color, index) => <span class="size-[3px] rounded-full bg-[var(--ec-dot)]"
                  style={controlStyle({ "--ec-dot": color || "var(--muted-foreground)" })} />)}
              </span>}
            </EventCalendarDayButton>)}
        </div>
      </section>
    ))}
  </div>
}

function Editor(input: { state: EventCalendarState; editorFields?: (draft: EventInput) => JSX.Element }) {
  if (input.state.overlay?.kind !== "editor") return null
  return <EventForm state={input.state} draft={input.state.overlay.editor.draft} editorFields={input.editorFields} />
}

type Choice = { id: string; label: string }

/* A Keyframery Select that submits under `name`, with "Unassigned" as its empty choice. */
function ChoiceSelect(input: {
  name: string; label: string; choices: readonly Choice[]; defaultValue?: string; placeholder?: string
}) {
  const items = input.choices.map((choice) => ({ value: choice.id, label: choice.label }))
  return <Select name={input.name} items={items} defaultValue={input.defaultValue || null} placeholder={(input.placeholder ?? "Unassigned")}>
    <SelectTrigger aria-label={input.label} class="w-full"><SelectValue /></SelectTrigger>
    <SelectContent>
      {items.map((item) => <SelectItem value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>)}
    </SelectContent>
  </Select>
}

const clocks = { h12: 12, h23: 24 } as const
/* Minutes between two local "YYYY-MM-DDTHH:mm" (or "YYYY-MM-DD") values, read as wall time. */
function wallMinutes(start: string, end: string) {
  const read = (value: string) => Date.parse((value.length === 10 ? value + "T00:00" : value) + ":00Z")
  return (read(end) - read(start)) / 60_000
}

function EventForm(input: { state: EventCalendarState; draft: EventInput; editorFields?: (draft: EventInput) => JSX.Element }) {
  const initial = editorValues(input.draft, input.state.timeZone)
  const [allDay, setAllDay] = createSignal(input.draft.allDay)
  const [start, setStart] = createSignal(initial.start)
  const [end, setEnd] = createSignal(initial.end)
  const locale = input.state.options.locale ?? input.state.inheritedLocale
  const hourCycle = input.state.options.hourCycle && input.state.options.hourCycle !== "locale" ? clocks[input.state.options.hourCycle] : undefined
  const id = createUniqueId()
  function toggle(value: boolean) {
    setStart((date) => value ? date.slice(0, 10) : date.slice(0, 10) + "T09:00")
    setEnd((date) => value ? date.slice(0, 10) : date.slice(0, 10) + "T09:30")
    setAllDay(value)
  }
  const length = () => wallMinutes(start(), end())
  const endpoints = () => [{ name: "start", label: "Starts", value: start(), set: setStart }, { name: "end", label: "Ends", value: end(), set: setEnd }] as const
  const calendars = input.state.options.calendars ?? []
  const categories = input.state.options.categories ?? []
  const keep = (choices: readonly Choice[], value?: string) => value && !choices.some((choice) => choice.id === value) ? [...choices, { id: value, label: value }] : choices
  return (
    <EventCalendarEditor>
      <form class="grid gap-4 text-[13px]" onSubmit={(event) => {
        event.preventDefault()
        const data = readEditor(new FormData(event.currentTarget), input.draft, input.state.timeZone)
        if (typeof data === "string") input.state.api.report(data)
        else input.state.api.save(data, event)
      }}>
        <label class="grid gap-1.5 font-medium">Title<Input name="title" required defaultValue={input.draft.title} /></label>
        <div class="grid gap-2.5">
          <div class="flex items-center justify-between gap-2">
            <label for={id + "-all-day"} class="font-medium">All day</label>
            <Switch id={id + "-all-day"} name="allDay" checked={allDay()} onCheckedChange={(checked) => toggle(checked)} />
          </div>
          {endpoints().map(({ name, label, value, set }) => {
            const choices = allDay() ? [] : editorInstants(value, input.state.timeZone)
            const date = value.slice(0, 10)
            const time = value.slice(11, 16)
            return <div class="grid gap-1.5">
              <div class="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 @max-[420px]:grid-cols-[3.25rem_minmax(0,1fr)]">
                <span id={`${id}-${name}`} class="font-medium">{label}</span>
                <DatePicker value={date} locale={locale} onValueChange={(next) => { if (typeof next === "string") set(allDay() ? next : `${next}T${time || "09:00"}`) }}>
                  <DatePickerField aria-labelledby={`${id}-${name}`}><DatePickerInput aria-label={`${label} date`} /><DatePickerTrigger /></DatePickerField>
                  <DatePickerContent />
                </DatePicker>
                {!allDay() && <TimeInput aria-label={`${label} time`} value={time || null} locale={locale} hourCycle={hourCycle}
                  class="@max-[420px]:col-start-2"
                  onValueChange={(next) => { if (next) set(`${date}T${next.slice(0, 5)}`) }} />}
              </div>
              <input type="hidden" name={name} value={value} />
              {choices.length > 1 && <div class="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2">
                <span class="text-xs text-muted-foreground">Offset</span>
                <Select name={name + "Choice"} defaultValue={initial[name === "start" ? "startChoice" : "endChoice"] || null} placeholder="Choose offset"
                  items={choices.map((timestamp) => ({ value: new Date(timestamp).toISOString(), label: formatClock(timestamp, input.state.timeZone, locale, input.state.options.hourCycle, true) }))}>
                  <SelectTrigger aria-label={`${label} offset`} class="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{choices.map((timestamp) => <SelectItem value={new Date(timestamp).toISOString()}>
                    <SelectItemText>{formatClock(timestamp, input.state.timeZone, locale, input.state.options.hourCycle, true)}</SelectItemText><SelectItemIndicator /></SelectItem>)}
                  </SelectContent>
                </Select>
              </div>}
            </div>
          })}
          <p aria-live="polite" class={cn("ps-[3.75rem] text-xs tabular-nums text-muted-foreground", length() <= 0 && "text-destructive")}>
            <span dir="auto">{length() > 0 ? formatDuration(length() * 60_000, locale) : "Ends before it starts"}</span>
          </p>
        </div>
        {(calendars.length > 0 || categories.length > 0 || input.draft.calendarId || input.draft.categoryId) && <div class="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
          {([{ name: "calendarId", label: "Calendar", choices: keep(calendars, input.draft.calendarId) }, { name: "categoryId", label: "Category", choices: keep(categories, input.draft.categoryId) }] as const).map(({ name, label, choices }) => (
            <div class="grid gap-1.5"><span class="font-medium">{label}</span>
              <ChoiceSelect name={name} label={label} choices={choices} defaultValue={input.draft[name]} />
            </div>
          ))}
        </div>}
        <div data-agent-hidden class="grid gap-2.5">
          <label class="grid gap-1.5 font-medium">Location<Input name="location" defaultValue={input.draft.location} /></label>
          <label class="grid gap-1.5 font-medium">Event link<Input name="url" type="url" defaultValue={input.draft.url} /></label>
          <label class="grid gap-1.5 font-medium">Notes<Textarea name="description" defaultValue={input.draft.description} class="min-h-16" /></label>
          {input.editorFields?.(input.draft)}
        </div>
        {input.draft.occurrence && <p class="text-xs text-muted-foreground">This event only</p>}
        {input.state.error && <p role="alert" class="text-destructive">{input.state.error}</p>}
        <div class="flex justify-end gap-2">
          <DialogClose class={keyClass}>Cancel</DialogClose>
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

type DetailsHeading = (props: { id?: string; class: string; children: JSX.Element }) => JSX.Element

/* Colour and title, the time, the calendar and category, then what you can do. */
function Details(input: {
  state: EventCalendarState; model: Model; Heading?: DetailsHeading; onClose?: () => void; inlineRemove?: boolean
}) {
  const event = input.model.overlayEvent
  if (!event) return null
  const action = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const href = safeLink(event.url)
  const editable = input.state.options.editable !== false
  const category = input.state.options.categories?.find((item) => item.id === event.categoryId)
  const calendar = input.state.options.calendars?.find((item) => item.id === event.calendarId)
  const color = category?.color ?? calendar?.color
  const status = input.state.options.eventStatuses?.[event.id]
  const sourceZone = "timeZone" in event && event.timeZone && event.timeZone !== input.state.timeZone ? event.timeZone : undefined
  return <EventCalendarDetails class="grid gap-3 text-[13px]" style={controlStyle({ "--ec-c": color || "var(--muted-foreground)" })}>
    {input.Heading && <div class="flex items-start gap-2.5">
      <span aria-hidden="true" class="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]" />
      <input.Heading class="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{event.title}</input.Heading>
      {input.onClose && <button type="button" aria-label="Close event details" onClick={input.onClose} class={cn(
        "-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>}
    </div>}
    <div class={cn("grid gap-1", input.Heading && "ps-5")}>
      <p class="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{longWhen(event, input.state.timeZone, input.model.locale, input.state.options.hourCycle)}
        {!event.allDay && <span class="ms-1.5 text-xs font-normal text-muted-foreground">{input.model.zoneLabel}</span>}</p>
      {sourceZone && <p class="text-xs text-muted-foreground tabular-nums" dir="auto">
        {when(event, sourceZone, input.model.locale, input.state.options.hourCycle)} · {sourceZone.split("/").pop()?.replaceAll("_", " ")}</p>}
    </div>
    {(category || calendar) && <div class={cn("flex flex-wrap gap-1.5", input.Heading && "ps-5")}>
      {calendar && <span class="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground">{calendar.label}</span>}
      {category && <span class="inline-flex h-6 items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--ec-c)_14%,transparent)] px-2.5 text-[11.5px] font-medium text-[color:color-mix(in_oklab,var(--ec-c)_60%,var(--foreground))]">
        <span aria-hidden="true" class="size-1.5 rounded-full bg-[var(--ec-c)]" />{category.label}</span>}
    </div>}
    <div data-agent-hidden class={cn("grid gap-2 empty:hidden", input.Heading && "ps-5")}>
      {event.location && <p>{event.location}</p>}
      {event.description && <p class="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>}
      {event.guests?.length ? <ul class="grid gap-1">{event.guests.map((guest) => <li>{guest.label}</li>)}</ul> : null}
      {href && <a href={href} class="underline underline-offset-2">Event link</a>}
    </div>
    {status && <EventCalendarStatus class="text-xs">{status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.")}</EventCalendarStatus>}
    {editable && <DetailsActions state={input.state} model={input.model} event={event} input={action} indent={Boolean(input.Heading)} inlineRemove={(input.inlineRemove ?? false)} />}
  </EventCalendarDetails>
}

/* Edit and Move stay one press away; the rarer actions sit in a menu, with Delete last. */
function DetailsActions(input: {
  state: EventCalendarState; model: Model; event: CalendarEvent; input: (nativeEvent: Event) => { reason: string; event: Event }
  indent: boolean; inlineRemove: boolean
}) {
  const more = cell<HTMLButtonElement | null>(null)
  const can = (kind: Parameters<NonNullable<EventCalendarOptions["canEditEvent"]>>[0]) => input.state.options.canEditEvent?.(kind, input.event) !== false
  const series = Boolean(input.event.occurrence && input.state.options.onEditSeriesRequest)
  const hasMore = can("resize") || can("remove") || series
  const removing = input.state.overlay?.kind === "remove" && input.state.overlay.from === "details" ? input.state.overlay : null
  /* Under a heading, the actions start on the same edge as the time and chips. */
  return <div class={cn("flex flex-wrap items-center gap-2 border-t border-border pt-3", input.indent && "ms-5")}>
    {can("update") && <Button type="button" variant="primary" size="sm" onClick={() => input.state.api.edit(input.event.id)}>Edit</Button>}
    {can("move") && <Button type="button" size="sm" onClick={() => input.state.api.editOnGrid(input.event.id, "move")}>Move</Button>}
    {hasMore && <Menu>
      <MenuTrigger ref={(el) => { more.current = el }} aria-label={`More actions for ${input.event.title}`} class="ms-auto h-7 w-7 px-0"><span aria-hidden="true" class="text-base leading-none">⋯</span></MenuTrigger>
      <MenuContent align="end" class="w-48">
        {can("resize") && <MenuItem value="start" onSelect={() => input.state.api.editOnGrid(input.event.id, "start")}>Change start</MenuItem>}
        {can("resize") && <MenuItem value="end" onSelect={() => input.state.api.editOnGrid(input.event.id, "end")}>Change end</MenuItem>}
        {series && <MenuItem value="series" onSelect={(select) => input.state.api.editSeries(input.event, input.input(select))}>Edit series</MenuItem>}
        {can("remove") && <><MenuSeparator /><MenuItem value="delete" class="text-destructive" onSelect={(select) => input.state.api.requestRemove(input.event, input.input(select), "details")}>Delete</MenuItem></>}
      </MenuContent>
    </Menu>}
    {removing && !input.inlineRemove && <RemoveConfirm state={input.state} model={input.model} anchor={more} returnTo={() => more.current}
      onCancel={() => requestAnimationFrame(() => more.current?.focus())} />}
  </div>
}

const scopes: { value: RemoveScope; label: string }[] = [
  { value: "this", label: "This event" }, { value: "following", label: "This and following" }, { value: "all", label: "All events" },
]

type Rectish = { getBoundingClientRect: () => DOMRect }

/* Where an anchored confirmation sits: under its anchor, end-aligned, above it when there's no room
   below, kept 8px inside the viewport. The arrow points back at the anchor's centre. */
function useAnchoredPlace(anchor: Rectish, content: RefObject<HTMLElement | null>, active: boolean) {
  const [place, setPlace] = createSignal<{ x: number; y: number; arrow: number; side: "top" | "bottom" } | null>(null)
  createEffect(() => [anchor, content, active], () => {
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
  })
  return place
}

/* Asks before a removal, beside what asked for it: the details' menu, or the event itself; a sheet
   on phones. Cancel has focus, so Enter deletes only from the Delete key itself; Escape goes back. */
function RemoveConfirm(input: {
  state: EventCalendarState; model: Model; anchor: RefObject<HTMLElement | null> | Rectish; onCancel?: () => void
  returnTo?: () => HTMLElement | null | undefined
}) {
  const overlay = input.state.overlay?.kind === "remove" ? input.state.overlay : null
  const cancel = cell<HTMLButtonElement | null>(null)
  const content = cell<HTMLDivElement | null>(null)
  void input.model
  const target = derive<Rectish>(() => "current" in input.anchor
    ? { getBoundingClientRect: () => (input.anchor as RefObject<HTMLElement | null>).current?.getBoundingClientRect() ?? new DOMRect() } : input.anchor)
  const sheet = input.state.compact
  const place = useAnchoredPlace(target, content, Boolean(overlay) && !sheet)
  if (!overlay) return null
  /* A task later, so the Escape that closes this has already passed the details under it. */
  const close = () => { setTimeout(() => { input.state.api.cancelRemove(); input.onCancel?.() }) }
  return <AlertDialog open onOpenChange={(open) => { if (!open) close() }}>
    <AlertDialogContent ref={(el) => { content.current = el }} initialFocus={() => cancel.current} finalFocus={input.returnTo ?? "none"} data-side={sheet ? undefined : place()?.side}
      data-presentation={sheet ? "sheet" : "popover"}
      style={controlStyle({ "--ec-confirm-x": `${place()?.x ?? -9999}px`, "--ec-confirm-y": `${place()?.y ?? -9999}px`, "--ec-confirm-arrow": `${place()?.arrow ?? 0}px` })}
      class={cn("overflow-visible rounded-[14px] p-4",
        sheet ? "inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-b-none pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))] after:absolute after:top-2 after:left-1/2 after:h-1 after:w-9 after:-translate-x-1/2 after:rounded-full after:bg-foreground/15"
          : "inset-auto start-auto m-0 w-[19rem] [left:var(--ec-confirm-x)] [top:var(--ec-confirm-y)] data-[side=bottom]:origin-top-right data-[side=top]:origin-bottom-right",
      )}>
      {!sheet && <span aria-hidden="true" class={cn(
        "absolute left-[calc(var(--ec-confirm-arrow)-6px)] size-3 rotate-45 bg-[var(--alert-dialog-face,var(--popover))]",
        place()?.side === "top" ? "-bottom-1.5 shadow-[1px_1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[1px_1px_0_0_rgb(255_255_255/0.08)]"
          : "-top-1.5 shadow-[-1px_-1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[-1px_-1px_0_0_rgb(255_255_255/0.08)]",
      )} />}
      <RemoveBody state={input.state} model={input.model} cancel={cancel} onCancel={close}
        Title={({ children }) => <AlertDialogTitle class="text-[14px] leading-5 break-words">{children}</AlertDialogTitle>}
        Description={({ children }) => <AlertDialogDescription class="mt-1 text-[12.5px] leading-[1.35] tabular-nums" dir="auto">{children}</AlertDialogDescription>} />
    </AlertDialogContent>
  </AlertDialog>
}

/* The question, the day and time, the series choice and the two keys, shared by every place that asks. */
function RemoveBody(input: {
  state: EventCalendarState; model: Model; cancel: RefObject<HTMLButtonElement | null>; onCancel: () => void
  Title: (props: { children: JSX.Element }) => JSX.Element; Description: (props: { children: JSX.Element }) => JSX.Element
}) {
  const overlay = input.state.overlay?.kind === "remove" ? input.state.overlay : null
  if (!overlay) return null
  const event = overlay.event
  const time = longWhen(event, input.state.timeZone, input.model.locale, input.state.options.hourCycle)
  return <>
    <input.Title>Delete “{event.title}”?</input.Title>
    <input.Description>{time}</input.Description>
    {event.occurrence && <RadioGroup aria-label="Which events to delete" value={overlay.scope}
      onValueChange={(scope) => input.state.api.setRemoveScope(scope as RemoveScope)} class="mt-3 grid gap-1.5">
      {scopes.map((scope) => <label class="flex cursor-pointer items-center gap-2.5 text-[13px] leading-5">
        <Radio value={scope.value} />{scope.label}
      </label>)}
    </RadioGroup>}
    {input.state.error && <p role="alert" class="mt-3 text-[12.5px] text-destructive">{input.state.error}</p>}
    <div class="mt-4 flex justify-end gap-2">
      <Button ref={(el) => { input.cancel.current = el }} type="button" size="md" onClick={input.onCancel}>Cancel</Button>
      <Button type="button" variant="primary" size="md" data-agent-confirm={`Remove ${event.title}, ${time}?`}
        style={controlStyle({ "--button-face": "var(--destructive)", "--button-ink": "white" })}
        onClick={(click) => input.state.api.confirmRemove({ reason: "remove-confirm", event: click })}>Delete event</Button>
    </div>
  </>
}

/* On a phone the question takes the details' place in the same sheet; Cancel brings the details back. */
function SheetRemove(input: { state: EventCalendarState; model: Model }) {
  const cancel = cell<HTMLButtonElement | null>(null)
  const id = createUniqueId()
  createEffect(() => [], () => { const frame = requestAnimationFrame(() => cancel.current?.focus()); return () => cancelAnimationFrame(frame) })
  return <div role="alertdialog" aria-modal="true" aria-labelledby={id + "-title"} aria-describedby={id + "-time"} data-ec-swap="">
    <RemoveBody state={input.state} model={input.model} cancel={cancel} onCancel={() => {
      const sheet = cancel.current?.closest<HTMLElement>('[data-slot="popover-content"]')
      input.state.api.cancelRemove()
      requestAnimationFrame(() => sheet?.querySelector<HTMLElement>('[aria-label^="More actions"]')?.focus())
    }}
      Title={({ children }) => <h2 id={id + "-title"} class="text-[14px] leading-5 font-semibold tracking-tight break-words">{children}</h2>}
      Description={({ children }) => <p id={id + "-time"} class="mt-1 text-[12.5px] leading-[1.35] text-muted-foreground tabular-nums" dir="auto">{children}</p>} />
  </div>
}

/* Points a popover at an event's card, read on every check, so it follows the grid as it scrolls. */
function useEventAnchor(frame: RefObject<HTMLElement | null>, id: string | undefined) {
  return derive(() => ({
    getBoundingClientRect: () => {
      const card = Array.from(frame.current?.querySelectorAll<HTMLElement>('[data-slot="event-calendar-event"]') ?? [])
        .find((element) => element.dataset.eventId === id)
      return card?.getBoundingClientRect() ?? frame.current?.getBoundingClientRect() ?? new DOMRect()
    },
  }))
}

/* The details float beside the event, on whichever side has room, so the week keeps its width. */
function DetailsPopover(input: { state: EventCalendarState; model: Model; frame: RefObject<HTMLElement | null> }) {
  const anchor = useEventAnchor(input.frame, input.model.overlayEvent?.id)
  /* Focus that drops to the page because a confirmation above closed is not the reader leaving. */
  const asking = input.state.compact && input.state.overlay?.kind === "remove" && input.state.overlay.from === "details"
  /* The calendar opens the details itself, so it moves focus into them once they show; Escape brings it back. */
  const box = cell<HTMLDivElement | null>(null)
  const shown = input.model.overlayEvent?.id
  createEffect(() => [shown], () => {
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
  })
  const close = (reason?: string) => {
    const now = input.state.overlay
    const lost = reason === "focus-out" && (!document.activeElement || document.activeElement === document.body)
    if (now?.kind === "remove" && now.from === "details" && input.state.compact) { if (reason !== "focus-out") input.state.api.cancelRemove() }
    else if (now?.kind === "details" && !lost) input.state.api.setOverlay(null)
  }
  return <Popover open presentation={input.state.compact ? "sheet" : "popover"}
    onOpenChange={(open, details) => { if (!open) close((details as { reason?: string } | undefined)?.reason) }}>
    <PopoverContent anchor={anchor} side="end" align="start" sideOffset={10} initialFocus="content"
      class="w-[18.5rem] p-4 data-[presentation=sheet]:px-4">
      {asking ? <SheetRemove state={input.state} model={input.model} /> : <div ref={(el) => { box.current = el }} data-ec-swap={input.state.compact ? "" : undefined}>
        <Details state={input.state} model={input.model} onClose={() => input.state.api.setOverlay(null)} inlineRemove={input.state.compact}
          Heading={props => <PopoverTitle class={props.class}>{props.children}</PopoverTitle>} />
      </div>}
    </PopoverContent>
  </Popover>
}

/* The calendar opens these popovers itself, so move focus in once they show: to the current day, or the first box. */
function FocusInside(input: { children: JSX.Element }) {
  const box = cell<HTMLDivElement | null>(null)
  createEffect(() => [], () => {
    const frame = requestAnimationFrame(() => {
      const find = (selector: string) => box.current?.querySelector<HTMLElement>(selector)
      ;(find('[data-slot="calendar-day"][tabindex="0"]') ?? find('[role="checkbox"]'))?.focus()
    })
    return () => cancelAnimationFrame(frame)
  })
  return <div ref={(el) => { box.current = el }} class="contents">{input.children}</div>
}

type Anchors = { date: RefObject<HTMLButtonElement | null>; filters: RefObject<HTMLButtonElement | null> }

/* A removal asked for on the event itself (the Delete key, or an agent) asks beside its card. */
function RemoveFromEvent(input: { state: EventCalendarState; model: Model; frame: RefObject<HTMLElement | null> }) {
  const anchor = useEventAnchor(input.frame, input.state.overlay?.kind === "remove" ? input.state.overlay.event.id : undefined)
  return <RemoveConfirm state={input.state} model={input.model} anchor={anchor} />
}

function Overlay(input: {
  state: EventCalendarState; model: Model; editorFields?: (draft: EventInput) => JSX.Element; anchors: Anchors; frame: RefObject<HTMLElement | null>
}) {
  const overlay = input.state.overlay
  if (!overlay) return null
  const presentation = input.state.options.presentation
  const details = overlay.kind === "details" || overlay.kind === "remove" && overlay.from === "details"
  if (details && (!input.model.overlayEvent || presentation === "panel")) return null
  if (details && presentation !== "dialog") return <DetailsPopover state={input.state} model={input.model} frame={input.frame} />
  if (overlay.kind === "remove" && overlay.from === "event") return <RemoveFromEvent state={input.state} model={input.model} frame={input.frame} />
  const close = () => input.state.api.setOverlay(null)
  if (overlay.kind === "date" || overlay.kind === "filters") {
    const trigger = overlay.kind === "date" ? input.anchors.date : input.anchors.filters
    return <Popover open onOpenChange={(open) => { if (!open) close() }}>
      <PopoverContent anchor={{ getBoundingClientRect: () => trigger.current?.getBoundingClientRect() ?? new DOMRect() }} side="bottom" align="start"
        class={overlay.kind === "date" ? "w-auto p-2" : "w-60"}>
        <PopoverTitle class={overlay.kind === "date" ? "sr-only" : "text-[13px]"}>{overlay.kind === "date" ? "Go to date" : "Calendars"}</PopoverTitle>
        {overlay.kind === "date" ? <FocusInside><Calendar
          value={input.state.date} locale={input.model.locale} min={input.state.options.minDate} max={input.state.options.maxDate}
          weekStartsOn={calendarSettings(input.state.options, input.state.inheritedLocale).weekStartsOn}
          onValueChange={(date, details) => {
            if (typeof date === "string" && input.state.api.setDate(date, { reason: "date-select", event: details.event }).accepted) close()
          }} /></FocusInside> : <FocusInside><div class="grid gap-2.5 pt-1 text-[13px]">
          {input.state.options.calendars?.map((choice) => <label class="flex cursor-pointer items-center gap-2.5">
            <Checkbox checked={input.state.visibleCalendarIds === null || input.state.visibleCalendarIds.includes(choice.id)}
              onCheckedChange={(_, details) => input.state.api.toggleCalendar(choice.id, { reason: "filter-change", event: details.event })} />
            {choice.label}
          </label>)}
        </div></FocusInside>}
      </PopoverContent>
    </Popover>
  }
  const title = overlay.kind === "details" ? input.model.overlayEvent?.title
        : overlay.kind === "overflow" ? `Events on ${overlay.date}` : overlay.kind === "editor" && overlay.editor.id ? "Edit event" : "New event"
  return (
    <Dialog open onOpenChange={(open) => { if (!open && input.state.overlay?.kind !== "remove") close() }} modal={!details || input.state.compact || presentation === "dialog"}>
      <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
        <DialogTitle>{title}</DialogTitle>
        {overlay.kind === "overflow" && <EventCalendarOverflow class="grid max-h-72 gap-1.5 overflow-y-auto">
          {input.model.overlayCards.map((item) => <Card item={item} state={input.state} />)}
        </EventCalendarOverflow>}
        {details && <Details state={input.state} model={input.model} />}
        {overlay.kind === "editor" && <Editor state={input.state} editorFields={input.editorFields} />}
      </DialogContent>
    </Dialog>
  )
}

/* "Event deleted · Undo" for six seconds after each removal; Undo puts it back where it was. */
function useRemovalToast(state: EventCalendarState) {
  const toaster = createToaster({ duration: 6000 })
  const shown = cell<string | undefined>(undefined)
  createEffect(() => state.removal, (removal) => {
    if (!removal) return
    if (shown.current) toaster.dismiss(shown.current)
    const count = removal.events.length
    shown.current = toaster(count === 1 ? "Event deleted" : `${count} events deleted`, {
      action: { label: "Undo", onAction: () => { state.api.undoRemove({ reason: "remove-undo" }) } },
    })
  })
  onCleanup(() => toaster.dismiss())
  return toaster
}

function Content(input: {
  state: EventCalendarState
  editorFields?: (draft: EventInput) => JSX.Element
  events?: EventCalendarOptions["events"]
  eventFilter?: EventCalendarOptions["eventFilter"]
}) {
  const model = derive(() => calendarModel({
    date: input.state.date, view: input.state.view, compact: input.state.compact,
    visibleRange: input.state.visibleRange, fetchRange: input.state.fetchRange, timeZone: input.state.timeZone,
    now: input.state.now, visibleCalendarIds: input.state.visibleCalendarIds, overlay: input.state.overlay,
    dragPreview: input.state.dragPreview, keyboardEdit: input.state.keyboardEdit, inheritedLocale: input.state.inheritedLocale,
    events: input.events ?? input.state.events,
    options: { ...input.state.options, eventFilter: input.eventFilter },
  }))
  const views = () => input.state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews
  const panel = () => input.state.options.presentation === "panel" && model.overlayEvent
  const anchors = { date: cell<HTMLButtonElement | null>(null), filters: cell<HTMLButtonElement | null>(null) }
  const frame = cell<HTMLDivElement | null>(null)
  const toaster = useRemovalToast(input.state)
  return (
    <>
      <style>{eventCalendarMotion}</style>
      <EventCalendarToolbar class="grid gap-2.5 px-0.5 pb-3">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div class="min-w-0">
            {input.state.options.label && <p class="text-xs font-medium text-muted-foreground">{input.state.options.label}</p>}
            <div class="flex items-center gap-1">
              <EventCalendarHeading aria-label={model.heading} class="text-xl font-semibold tracking-[-0.02em] @min-[900px]:text-[1.65rem]">
                <span aria-hidden="true" dir="auto">{model.headingParts.main}{model.headingParts.year && <span class="ms-[0.3em] text-muted-foreground">{model.headingParts.year}</span>}</span>
              </EventCalendarHeading>
              <EventCalendarDateTrigger ref={(el) => { anchors.date.current = el }} class={cn("inline-grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
                <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
              </EventCalendarDateTrigger>
            </div>
          </div>
          {model.ready && <EventCalendarCreate class={primary}><span aria-hidden="true" class="text-base leading-3">+</span> New event</EventCalendarCreate>}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex items-center rounded-[10px] border border-border bg-background shadow-xs">
            <EventCalendarPrevious class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
            <EventCalendarToday class={cn(navKey, "border-x border-border px-3")}>Today</EventCalendarToday>
            <EventCalendarNext class={navKey}><span aria-hidden="true" class="text-base rtl:rotate-180">›</span></EventCalendarNext>
          </div>
          {Boolean(input.state.options.calendars?.length) && <EventCalendarFiltersTrigger ref={(el) => { anchors.filters.current = el }} class={keyClass}>Calendars</EventCalendarFiltersTrigger>}
          <EventCalendarViewTrigger class="ms-auto">
            <SegmentedControl aria-label="Calendar view" value={input.state.view} class="@max-[660px]:hidden"
              onValueChange={(view, details) => { if (view) input.state.api.setView(view as View, { reason: "view-select", event: details.event }) }}>
              {views().map((view) => <SegmentedControlItem value={view}>{view[0].toUpperCase() + view.slice(1)}</SegmentedControlItem>)}
            </SegmentedControl>
            <div class="hidden w-32 @max-[660px]:block">
              <Select value={input.state.view} items={views().map((view) => ({ value: view, label: view[0].toUpperCase() + view.slice(1) }))}
                onValueChange={(view, details) => { if (view) input.state.api.setView(view as View, { reason: "view-select", event: details.event }) }}>
                <SelectTrigger aria-label="Calendar view" class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{views().map((view) => <SelectItem value={view}><SelectItemText>{view[0].toUpperCase() + view.slice(1)}</SelectItemText><SelectItemIndicator /></SelectItem>)}</SelectContent>
              </Select>
            </div>
          </EventCalendarViewTrigger>
        </div>
      </EventCalendarToolbar>
      <div ref={(el) => { frame.current = el }} class={cn("overflow-hidden rounded-xl border", border)}>
        {model.strip.length > 0 && <EventCalendarDayStrip class={cn("flex border-b", border)}>
          {model.strip.map((day) => <EventCalendarDayButton value={day.date}
            aria-label={day.label} class={cn("grid min-h-12 min-w-0 flex-1 place-items-center content-center gap-0.5 border-e text-[11px] last:border-e-0 aria-pressed:bg-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_6%,transparent)]", rule, day.weekend && weekend, eventCalendarPress)}>
            <span class={cn("text-[10px] font-medium text-muted-foreground", day.today && "text-[color:var(--ec-accent)]")}>{day.weekday}</span>
            <strong class={cn("inline-grid size-6 place-items-center rounded-full text-[12.5px] font-semibold tabular-nums", day.today && "bg-[var(--ec-accent)] text-white")}>{day.number}</strong>
          </EventCalendarDayButton>)}
        </EventCalendarDayStrip>}
        <div class="flex min-w-0 @max-[660px]:flex-col">
          <div class="min-w-0 flex-1">
            {model.invalidZone && <EventCalendarStatus class="p-4">Choose a supported IANA time zone.</EventCalendarStatus>}
            {!model.ready && !model.invalidZone && <EventCalendarStatus class="p-4 text-muted-foreground">Loading schedule…</EventCalendarStatus>}
            {model.rows.length > 0 && <ScheduleGrid state={input.state} model={model} />}
            {model.agenda.length > 0 && <Agenda state={input.state} model={model} />}
            {input.state.view === "year" && <Year model={model} />}
          </div>
          {panel() && <aside aria-label={model.overlayEvent?.title} class={cn(
            "w-60 shrink-0 border-s bg-muted/30 p-4 @max-[660px]:w-full @max-[660px]:border-s-0 @max-[660px]:border-t", border,
          )}>
            <div class="mb-2 flex items-center justify-between gap-2">
              <h3 class="text-sm font-semibold">{model.overlayEvent?.title}</h3>
              <button type="button" class={keyClass} aria-label="Close event details" onClick={() => input.state.api.setOverlay(null)}>×</button>
            </div>
            <Details state={input.state} model={model} />
          </aside>}
        </div>
      </div>
      {input.state.options.busy && <EventCalendarStatus class="px-2 pt-2 text-xs text-muted-foreground">Loading events…</EventCalendarStatus>}
      {model.invalidCount > 0 && <EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{model.invalidCount} invalid event records.</EventCalendarStatus>}
      {input.state.error && input.state.overlay?.kind !== "editor" && input.state.overlay?.kind !== "remove" && <EventCalendarStatus class="px-2 pt-2 text-xs text-destructive">{input.state.error}</EventCalendarStatus>}
      {input.state.keyboardEdit && <p aria-hidden="true" class="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2 text-[11px] text-muted-foreground">
        {[["Arrows", input.state.keyboardEdit.mode === "move" ? "move" : "resize"], ["Enter", "apply"], ["Esc", "cancel"]].map(([key, label]) => <span class="inline-flex items-center gap-1">
          <kbd class="rounded-[4px] border border-border bg-background px-1 font-sans text-[10px] leading-4 text-foreground shadow-xs">{key}</kbd>{label}</span>)}
      </p>}
      <EventCalendarPreview class="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-[var(--event-calendar-event-radius,6px)] border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--event-calendar-ink,var(--foreground))_45%,transparent)] data-[invalid=true]:border-destructive" />
      <For each={input.state.overlay ? [input.state.overlay.kind] : []}>
        {() => <Overlay state={input.state} model={model} editorFields={input.editorFields} anchors={anchors} frame={frame} />}
      </For>
      <ToastRegion toaster={toaster} side="bottom" align="end" aria-label="Calendar notifications" />
    </>
  )
}

export type EventCalendarProps = ComponentProps<typeof EventCalendarRoot> & SpeedProps & {
  editorFields?: (draft: EventInput) => JSX.Element
}

export function EventCalendar(input: EventCalendarProps) {
  const props = omit(input, "speed", "class", "children", "editorFields")
  const base = cn("@container min-w-0 w-full font-sans text-[13px]", accentDefaults, surface)
  return (
    <Speed speed={input.speed}>
      <EventCalendarRoot
        {...props}
        class={withClass(base, input.class)}
      >
        {input.children ?? ((state) => <Content state={state} editorFields={input.editorFields} events={props.events} eventFilter={props.eventFilter} />)}
      </EventCalendarRoot>
    </Speed>
  )
}
