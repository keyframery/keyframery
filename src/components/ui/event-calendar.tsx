"use client"

export * from "@/components/primitives/event-calendar"

/*
 * --event-calendar-surface        Calendar surface (background)
 * --event-calendar-ink            Calendar text (foreground)
 * --event-calendar-grid-line      Day and hour rules (border)
 * --event-calendar-off-hours      Off-hours and spill-date surface (muted)
 * --event-calendar-accent         Selection, clock and fallback category (primary)
 * --event-calendar-event-surface  Default event fill (accent)
 * --event-calendar-event-radius   Event corners (6px)
 * --event-calendar-hour-height    Hour height (60px comfortable, 48px compact)
 */

import * as React from "react"

import {
  calendarViews, entryLabel, type EventCalendarOptions, type EventCalendarState, type EventInput, type ScheduleCell, type View,
} from "@/components/core/event-calendar"
import { formatClock, safeLink } from "@/components/core/event-calendar-date"
import {
  calendarModel, editorInstants, editorValues, readEditor, type CalendarCard, type CalendarCell,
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
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

type Model = ReturnType<typeof calendarModel>
type Style = React.CSSProperties & Record<`--${string}`, string | number | undefined>

const surface = "bg-[var(--event-calendar-surface,var(--background))] text-[color:var(--event-calendar-ink,var(--foreground))]"
const border = "border-[var(--event-calendar-grid-line,var(--border))]"
const muted = "bg-[var(--event-calendar-off-hours,var(--muted))]"
const keyClass = cn(
  "inline-flex min-h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[13px] leading-none font-medium shadow-xs hover:bg-accent aria-disabled:opacity-50",
  "@max-[660px]:min-h-10",
  eventCalendarPress,
)
const primary = cn(keyClass, "border-transparent bg-primary text-primary-foreground hover:bg-primary/90")
const field = "h-9 w-full min-w-0 rounded-[10px] border border-input bg-background px-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
const rowClass = "grid grid-cols-[var(--ec-columns)]"
const cardClass = cn(
  "block min-w-0 cursor-pointer overflow-hidden rounded-[var(--event-calendar-event-radius,6px)] border-s-2 border-s-[var(--ec-color,var(--event-calendar-accent,var(--primary)))] text-start",
  "bg-[var(--ec-fill,var(--event-calendar-event-surface,var(--accent)))] text-[color:var(--event-calendar-ink,var(--foreground))]",
  "aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-[var(--ec-color,var(--event-calendar-accent,var(--primary)))]",
  "data-dragging:opacity-35 data-[status=pending]:opacity-60 data-[status=failed]:outline-destructive",
  eventCalendarPress,
)
function controlStyle(style: Style): Style { return style }

function Card({ item, cell, state }: { item: CalendarCard; cell?: ScheduleCell; state: EventCalendarState }) {
  const timed = item.top !== undefined
  const span = item.span !== undefined
  const agenda = !cell
  const style = controlStyle({
    "--ec-color": item.color,
    "--ec-fill": item.color ? "color-mix(in oklab,var(--event-calendar-surface,var(--background)),var(--ec-color) 18%)" : undefined,
    "--ec-card-top": item.top === undefined ? undefined : `calc(${item.top} * var(--ec-step))`,
    "--ec-card-height": item.height === undefined ? undefined : `calc(${item.height} * var(--ec-step) - 2px)`,
    "--ec-card-start": item.offset === undefined ? "3px" : `calc(${item.offset}% + 3px)`,
    "--ec-card-width": item.width === undefined ? `calc(${item.span ?? 1} * 100% - 6px)` : `calc(${item.width}% - 6px)`,
    "--ec-card-lane": item.lane ?? 0,
  })
  const positioned = timed ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[var(--ec-card-top)] h-[var(--ec-card-height)] w-[var(--ec-card-width)] flex flex-col items-start justify-start px-1.5 py-1"
    : span ? "absolute z-10 inset-s-[var(--ec-card-start)] top-[calc(var(--ec-band-top)+var(--ec-card-lane)*1.34rem)] h-5 w-[var(--ec-card-width)] px-1.5"
      : "w-full px-2.5 py-2.5"
  const grip = "absolute z-20 touch-none rounded-full bg-current/35 opacity-0 hover:opacity-100 group-hover:opacity-40"
  const editable = cell && state.options.editable !== false && state.options.canEditEvent?.("resize", item.event) !== false
  const category = state.options.categories?.find((choice) => choice.id === item.event.categoryId)?.label
  return (
    <>
      <EventCalendarEvent
        value={item.key} eventId={item.event.id} cell={cell} aria-label={item.name}
        data-agent-hidden={state.options.agentEventLabel?.(item.event) === null ? "" : undefined}
        className={cn(cardClass, positioned, "group", item.continuesBefore && "rounded-s-none border-s-transparent", item.continuesAfter && "rounded-e-none",
          span && state.view === "month" && "@max-[660px]:top-[calc(1.85rem+var(--ec-card-lane)*0.36rem)] @max-[660px]:h-1 @max-[660px]:p-0 @max-[660px]:bg-[var(--ec-color,var(--primary))]")}
        style={style}
      >
        <span className={cn("max-w-full text-[11px] leading-[1.25] font-semibold", timed ? "line-clamp-2" : "block truncate", agenda && "text-[13px]", span && state.view === "month" && "@max-[660px]:sr-only")}>{item.event.title}</span>
        {(timed || agenda) && <span className="block truncate text-[10px] leading-[1.3] text-muted-foreground tabular-nums">{item.time}{agenda && category ? " · " + category : ""}</span>}
      </EventCalendarEvent>
      {editable && (timed || span) && (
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

function Cells({ item, state, month, hour }: { item: CalendarCell; state: EventCalendarState; month: boolean; hour?: boolean }) {
  const { value, row, col, date, instant, unavailable } = item
  const cell = { value, row, col, date, instant, unavailable }
  return (
    <EventCalendarCell
      {...cell} aria-label={item.label + (item.background ? " · " + item.background : "")}
      data-events={item.ids.length ? JSON.stringify(item.ids) : undefined}
      data-background={item.background}
      className={cn(
        "relative min-w-0 border-s outline-none hover:bg-accent/25 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        border, hour && "border-t", (item.outside || item.offHours || unavailable || item.background) && muted,
        "aria-selected:bg-accent aria-disabled:cursor-not-allowed",
      )}
    >
      {month && <EventCalendarDateButton value={date} aria-label={item.label} className={cn(
        "m-1 inline-grid size-6 place-items-center rounded-full text-[11px] font-medium hover:bg-accent aria-current:border aria-current:border-border",
        date === state.date && "bg-primary text-primary-foreground hover:bg-primary", item.outside && "opacity-55", eventCalendarPress,
      )}>{item.text}</EventCalendarDateButton>}
      {item.cards.map((card) => <Card key={card.key} item={card} cell={cell} state={state} />)}
      {item.more.length > 0 && <EventCalendarMore
        value={value + "/more"} date={date} ids={item.more}
        className={cn(
          "absolute z-20 rounded border border-border bg-background px-1 text-[10px] leading-4 shadow-xs hover:bg-accent",
          month ? "inset-s-1 bottom-1" : "inset-e-1 bottom-0",
          month && "@max-[660px]:leading-3", eventCalendarPress,
        )}
      >+{item.more.length}<span className="max-sm:sr-only"> more</span></EventCalendarMore>}
      {item.now !== undefined && <EventCalendarNow value={value + "/now"} position={item.now}
        className="pointer-events-none absolute inset-x-0 top-[calc(var(--event-calendar-now-position)*var(--ec-step))] z-10 h-px bg-[var(--event-calendar-accent,var(--primary))] before:absolute before:inset-s-0 before:-top-0.5 before:size-[5px] before:rounded-full before:bg-[var(--event-calendar-accent,var(--primary))]">
        <span className="absolute inset-s-2 -top-2 whitespace-nowrap bg-background px-0.5 text-[10px] font-medium tabular-nums text-[color:var(--event-calendar-accent,var(--primary))]">{item.nowLabel}</span>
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
      const top = initial.offsetTop - (header?.offsetHeight ?? 0) - (shelf?.offsetHeight ?? 0)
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
          "--ec-columns": `${model.timed ? "3.4rem " : state.options.showWeekNumbers ? "1.65rem " : ""}repeat(${model.columns}, minmax(0, 1fr))`,
          "--ec-step": `calc(var(--event-calendar-hour-height,${state.options.density === "compact" ? 48 : 60}px) * ${model.snapMinutes / 60})`,
          "--ec-band-top": month ? "2rem" : "0.25rem",
          "--ec-all-day-height": `${Math.max(34, 8 + model.laneCount * 22)}px`,
        })}
      >
        <EventCalendarRow value="headers" data-grid-header className={cn(rowClass, "sticky top-0 z-30 border-b", surface, border)}>
          {model.timed && <EventCalendarTimeRail className="grid place-items-center text-[10px] text-muted-foreground">Time</EventCalendarTimeRail>}
          {month && state.options.showWeekNumbers && <span aria-hidden />}
          {model.headers.map((day) => <EventCalendarColumnHeader
            key={day.date} value={day.date} aria-label={model.timed ? day.label : day.weekday}
            className={cn("flex min-w-0 items-center gap-2 border-s px-2 text-[11px] text-muted-foreground", border, model.timed ? "h-10" : "h-8",
              model.timed && day.date === state.date && muted)}
          >{day.weekday}{model.timed && <strong className="text-sm font-semibold text-foreground">{day.number}</strong>}</EventCalendarColumnHeader>)}
        </EventCalendarRow>
        {model.timed && <EventCalendarRow value="all-day" data-all-day-row className={cn(rowClass,
          "sticky top-10 z-20 h-[var(--ec-all-day-height)] border-b", surface, border)}>
          <EventCalendarTimeRail className="self-center px-2 text-[10px] text-muted-foreground">All day</EventCalendarTimeRail>
          {model.rows[0].cells.map((item) => <Cells key={item.value} item={item} state={state} month={false} />)}
        </EventCalendarRow>}
        <div key={state.sequence} role="presentation" data-period-motion={state.direction}>
          {model.rows.slice(model.timed ? 1 : 0).map((row, index) => (
            <EventCalendarRow key={row.key} value={row.key}
              data-initial-time={model.timed && index === model.scrollRow ? "" : undefined}
              className={cn(rowClass, month ? "min-h-[5.8rem] border-b last:border-b-0 @max-[660px]:min-h-14" : "h-[var(--ec-step)]", border)}
            >
              {model.timed && <EventCalendarTimeRail className="relative min-w-0 tabular-nums text-muted-foreground">
                {row.label && <span className="absolute inset-e-2 top-1 whitespace-nowrap text-[10px]">{row.label}</span>}
              </EventCalendarTimeRail>}
              {month && row.weekNumber !== undefined && <span aria-hidden className="p-1 text-[10px] text-muted-foreground">{row.weekNumber}</span>}
              {row.cells.map((item) => <Cells key={item.value} item={item} state={state} month={month} hour={row.hour} />)}
            </EventCalendarRow>
          ))}
        </div>
      </EventCalendarGrid>
    </EventCalendarViewport>
  )
}

function Agenda({ state, model }: { state: EventCalendarState; model: Model }) {
  if (!model.agenda.length) return null
  return <EventCalendarAgenda className={cn("grid gap-4 p-3", state.view === "month" && "border-t", border)} data-period-motion={state.direction}>
    {model.agenda.map(({ day, cards }) => <EventCalendarAgendaGroup key={day.date} value={day.date} aria-label={day.label} className="grid gap-2">
      <h3 className="text-[13px] font-semibold">{day.label}</h3>
      {cards.length ? <EventCalendarAgendaList value={day.date} className="grid gap-1.5">
        {cards.map((item) => <EventCalendarAgendaItem key={item.key} value={item.key}><Card item={item} state={state} /></EventCalendarAgendaItem>)}
      </EventCalendarAgendaList> : <EventCalendarEmpty className="text-xs text-muted-foreground">No events scheduled.</EventCalendarEmpty>}
    </EventCalendarAgendaGroup>)}
  </EventCalendarAgenda>
}

function Year({ model }: { model: Model }) {
  return <div className="grid grid-cols-4 gap-4 p-3 @max-[900px]:grid-cols-3 @max-[660px]:grid-cols-2 @max-[420px]:grid-cols-1">
    {model.groups.map(({ month, label, days, columns }) => (
      <section key={month} aria-label={label} className={cn("min-w-0 rounded-lg border p-2", border)}>
        <h3 className="mb-2 text-xs font-semibold">{label}</h3>
        <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }}>
          {days.map(({ day, count }) => day.date.slice(0, 7) !== month.slice(0, 7)
            ? <span key={day.date} aria-hidden />
            : <EventCalendarDayButton key={day.date} value={day.date}
              aria-label={`${day.label}, ${count} ${count === 1 ? "event" : "events"}`}
              className={cn("grid h-7 place-items-center rounded text-[11px] tabular-nums hover:bg-accent aria-current:bg-accent", eventCalendarPress,
                count > 0 && "font-bold decoration-[var(--event-calendar-accent,var(--primary))] underline underline-offset-2")}
            >{day.number}</EventCalendarDayButton>)}
        </div>
      </section>
    ))}
  </div>
}

function Editor({ state, editorFields }: { state: EventCalendarState; editorFields?: (draft: EventInput) => React.ReactNode }) {
  if (state.overlay?.kind !== "editor") return null
  return <EventForm key={state.overlay.editor.id ?? "new"} state={state} draft={state.overlay.editor.draft} editorFields={editorFields} />
}

function EventForm({ state, draft, editorFields }: { state: EventCalendarState; draft: EventInput; editorFields?: (draft: EventInput) => React.ReactNode }) {
  const initial = editorValues(draft, state.timeZone)
  const [allDay, setAllDay] = React.useState(draft.allDay)
  const [start, setStart] = React.useState(initial.start)
  const [end, setEnd] = React.useState(initial.end)
  const locale = state.options.locale ?? state.inheritedLocale
  function toggle(value: boolean) {
    setStart((date) => value ? date.slice(0, 10) : date + "T09:00")
    setEnd((date) => value ? date.slice(0, 10) : date + "T09:30")
    setAllDay(value)
  }
  const endpoints = [{ name: "start", label: "Starts", value: start, set: setStart }, { name: "end", label: "Ends", value: end, set: setEnd }] as const
  return (
    <EventCalendarEditor>
      <form className="grid gap-3 text-[13px]" onSubmit={(event) => {
        event.preventDefault()
        const data = readEditor(new FormData(event.currentTarget), draft, state.timeZone)
        if (typeof data === "string") state.api.report(data)
        else state.api.save(data, event.nativeEvent)
      }}>
        <label className="grid gap-1 font-medium">Title<input name="title" required defaultValue={draft.title} className={field} /></label>
        <label className="flex items-center gap-2"><input name="allDay" type="checkbox" checked={allDay} onChange={(event) => toggle(event.target.checked)} /> All day</label>
        <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
          {endpoints.map(({ name, label, value, set }) => {
            const choices = allDay ? [] : editorInstants(value, state.timeZone)
            return <div key={name} className="grid min-w-0 gap-1">
              <label className="grid gap-1 font-medium">{label}
                <input name={name} type={allDay ? "date" : "datetime-local"} step={allDay ? undefined : "any"} required value={value} onChange={(event) => set(event.target.value)} className={field} />
              </label>
              {choices.length > 1 && <label className="grid gap-1">{label} offset
                <select name={name + "Choice"} key={value} className={field} defaultValue={initial[name === "start" ? "startChoice" : "endChoice"]}>
                  <option value="">Choose offset</option>
                  {choices.map((timestamp) => <option key={timestamp} value={new Date(timestamp).toISOString()}>{formatClock(timestamp, state.timeZone, locale, state.options.hourCycle, true)}</option>)}
                </select>
              </label>}
            </div>
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {([{ name: "calendarId", label: "Calendar", choices: state.options.calendars }, { name: "categoryId", label: "Category", choices: state.options.categories }] as const).map(({ name, label, choices }) => (
            <label key={name} className="grid gap-1 font-medium">{label}
              <select name={name} className={field} defaultValue={draft[name] ?? ""}>
                <option value="">Unassigned</option>
                {draft[name] && !choices?.some((choice) => choice.id === draft[name]) && <option value={draft[name]}>{draft[name]}</option>}
                {choices?.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div data-agent-hidden className="grid gap-2">
          <label className="grid gap-1">Location<input name="location" defaultValue={draft.location} className={field} /></label>
          <label className="grid gap-1">Event link<input name="url" type="url" defaultValue={draft.url} className={field} /></label>
          <label className="grid gap-1">Notes<textarea name="description" defaultValue={draft.description} className={cn(field, "h-auto min-h-14 py-1.5")} /></label>
          {editorFields?.(draft)}
        </div>
        {draft.occurrence && <p className="text-xs text-muted-foreground">This event only</p>}
        {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
        <div className="flex justify-end gap-2">
          <DialogClose className={keyClass}>Cancel</DialogClose>
          <Button type="submit">Save event</Button>
        </div>
      </form>
    </EventCalendarEditor>
  )
}

function Details({ state, model }: { state: EventCalendarState; model: Model }) {
  const event = model.overlayEvent
  if (!event) return null
  const input = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const href = safeLink(event.url)
  const editable = state.options.editable !== false
  const category = state.options.categories?.find((item) => item.id === event.categoryId)
  const calendar = state.options.calendars?.find((item) => item.id === event.calendarId)
  const status = state.options.eventStatuses?.[event.id]
  return <EventCalendarDetails className="grid gap-3 text-[13px]">
    {(category || calendar) && <div className="flex flex-wrap gap-1.5 text-[11px] font-medium text-muted-foreground">
      {[category, calendar].filter(Boolean).map((label) => <span key={label!.id + label!.label} className="rounded-full bg-accent px-2 py-0.5">{label!.label}</span>)}
    </div>}
    <p className="text-xs text-muted-foreground">{entryLabel({ ...event, title: "" }, state.timeZone, model.locale, state.options.hourCycle).replace(/ · $/, "")}</p>
    {!event.allDay && event.timeZone && event.timeZone !== state.timeZone && <p className="text-xs text-muted-foreground">{entryLabel({ ...event, title: "" }, event.timeZone, model.locale, state.options.hourCycle).replace(/ · $/, "")}</p>}
    <div data-agent-hidden className="grid gap-2 empty:hidden">
      {event.location && <p>{event.location}</p>}
      {event.description && <p className="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>}
      {event.guests?.length ? <ul className="grid gap-1">{event.guests.map((guest) => <li key={guest.id}>{guest.label}</li>)}</ul> : null}
      {href && <a href={href} className="underline underline-offset-2">Event link</a>}
    </div>
    {status && <EventCalendarStatus className="text-xs">{status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.")}</EventCalendarStatus>}
    {editable && <div className="flex flex-wrap gap-2">
      {state.options.canEditEvent?.("update", event) !== false && <button type="button" className={primary} onClick={() => state.api.edit(event.id)}>Edit time</button>}
      {state.options.canEditEvent?.("move", event) !== false && <button type="button" className={keyClass} onClick={() => state.api.editOnGrid(event.id, "move")}>Move</button>}
      {state.options.canEditEvent?.("resize", event) !== false && <><button type="button" className={keyClass} onClick={() => state.api.editOnGrid(event.id, "start")}>Resize start</button><button type="button" className={keyClass} onClick={() => state.api.editOnGrid(event.id, "end")}>Resize end</button></>}
      {state.options.canEditEvent?.("remove", event) !== false && <button type="button" className={keyClass} onClick={(click) => state.api.requestRemove(event, input(click.nativeEvent))}>Delete</button>}
      {event.occurrence && state.options.onEditSeriesRequest && <button type="button" className={keyClass} onClick={(click) => state.api.editSeries(event, input(click.nativeEvent))}>Edit series</button>}
    </div>}
  </EventCalendarDetails>
}

function Overlay({ state, model, editorFields }: { state: EventCalendarState; model: Model; editorFields?: (draft: EventInput) => React.ReactNode }) {
  const overlay = state.overlay
  if (!overlay || (overlay.kind === "details" && (!model.overlayEvent || state.options.presentation === "panel"))) return null
  const close = () => state.api.setOverlay(null)
  if (overlay.kind === "remove") {
    const question = `Remove ${overlay.event.title} on ${overlay.event.start.slice(0, 10)}?`
    return <AlertDialog open onOpenChange={(open) => { if (!open) close() }}>
      <AlertDialogContent>
        <AlertDialogTitle>{question}</AlertDialogTitle>
        <AlertDialogDescription>This removes the event from the schedule.</AlertDialogDescription>
        {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        <div className="flex justify-end gap-2">
          <AlertDialogClose value="cancel" className={keyClass}>Cancel</AlertDialogClose>
          <Button type="button" variant="destructive" data-agent-confirm={question} onClick={(event) => state.api.confirmRemove({ reason: "remove-confirm", event: event.nativeEvent })}>Confirm event removal</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  }
  const title = overlay.kind === "date" ? "Go to date"
    : overlay.kind === "filters" ? "Calendars"
      : overlay.kind === "details" ? model.overlayEvent?.title
        : overlay.kind === "overflow" ? `Events on ${overlay.date}` : overlay.kind === "editor" && overlay.editor.id ? "Edit event" : "New event"
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }} modal={overlay.kind !== "details" || state.compact || state.options.presentation === "dialog"}>
      <DialogContent className="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
        <DialogTitle>{title}</DialogTitle>
        {overlay.kind === "date" && <Calendar
          value={state.date} locale={model.locale} min={state.options.minDate} max={state.options.maxDate}
          onValueChange={(date, details) => {
            if (typeof date === "string" && state.api.setDate(date, { reason: "date-select", event: details.event }).accepted) close()
          }}
        />}
        {overlay.kind === "filters" && <div className="grid gap-2 text-sm">
          {state.options.calendars?.map((choice) => <label key={choice.id} className="flex items-center gap-2">
            <input type="checkbox" checked={state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)}
              onChange={(event) => state.api.toggleCalendar(choice.id, { reason: "filter-change", event: event.nativeEvent })} />
            {choice.label}
          </label>)}
        </div>}
        {overlay.kind === "overflow" && <EventCalendarOverflow className="grid max-h-72 gap-1.5 overflow-y-auto">
          {model.overlayCards.map((item) => <Card key={item.key} item={item} state={state} />)}
        </EventCalendarOverflow>}
        {overlay.kind === "details" && <Details state={state} model={model} />}
        {overlay.kind === "editor" && <Editor state={state} editorFields={editorFields} />}
      </DialogContent>
    </Dialog>
  )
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
    state.now, state.visibleCalendarIds, state.overlay, state.inheritedLocale, state.timeZone, events, eventFilter])
  const views = state.options.availableViews?.filter((view) => calendarViews.includes(view)) ?? calendarViews
  const panel = state.options.presentation === "panel" && model.overlayEvent
  return (
    <>
      <style href="kf-event-calendar" precedence="default">{eventCalendarMotion}</style>
      <EventCalendarToolbar className="grid gap-2 px-0.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            {state.options.label && <p className="text-xs font-medium text-muted-foreground">{state.options.label}</p>}
            <EventCalendarHeading className="text-xl font-semibold tracking-tight @min-[900px]:text-[1.65rem]">{model.heading}</EventCalendarHeading>
          </div>
          {model.ready && <EventCalendarCreate className={primary}><span aria-hidden className="text-base leading-3">+</span> New event</EventCalendarCreate>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <EventCalendarPrevious className={keyClass}><span aria-hidden className="text-base rtl:rotate-180">‹</span></EventCalendarPrevious>
          <EventCalendarNext className={keyClass}><span aria-hidden className="text-base rtl:rotate-180">›</span></EventCalendarNext>
          <EventCalendarToday className={keyClass}>Today</EventCalendarToday>
          <EventCalendarDateTrigger className={keyClass}>Go to date</EventCalendarDateTrigger>
          {Boolean(state.options.calendars?.length) && <EventCalendarFiltersTrigger className={keyClass}>Calendars</EventCalendarFiltersTrigger>}
          <span className="min-w-0 px-1 text-[11px] text-muted-foreground">{state.timeZone}</span>
          <EventCalendarViewTrigger className="ms-auto">
            <select aria-label="Calendar view" value={state.view} className={cn(keyClass, "capitalize")}
              onChange={(event) => state.api.setView(event.target.value as View, { reason: "view-select", event: event.nativeEvent })}>
              {views.map((view) => <option key={view} value={view}>{view[0].toUpperCase() + view.slice(1)}</option>)}
            </select>
          </EventCalendarViewTrigger>
        </div>
      </EventCalendarToolbar>
      <div className={cn("overflow-hidden rounded-xl border", border)}>
        {model.strip.length > 0 && <EventCalendarDayStrip className={cn("flex border-b", border)}>
          {model.strip.map((day) => <EventCalendarDayButton key={day.date} value={day.date}
            aria-label={day.label} className={cn("grid min-h-11 min-w-0 flex-1 place-content-center border-e text-[11px] last:border-e-0 aria-pressed:bg-accent", border, eventCalendarPress)}>
            <span className="text-muted-foreground">{day.weekday}</span><strong>{day.number}</strong>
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
      {state.keyboardEdit && <EventCalendarStatus className="px-2 pt-2 text-xs">{entryLabel(state.keyboardEdit.candidate, state.timeZone, model.locale)}. Enter to apply or Escape to cancel.</EventCalendarStatus>}
      <EventCalendarPreview className="pointer-events-none fixed start-[var(--event-calendar-preview-x)] top-[var(--event-calendar-preview-y)] z-50 h-[var(--event-calendar-preview-height)] w-[var(--event-calendar-preview-width)] rounded-sm border-2 border-ring bg-accent/50 data-[invalid=true]:border-destructive" />
      <Overlay state={state} model={model} editorFields={editorFields} />
    </>
  )
}

export type EventCalendarProps = React.ComponentProps<typeof EventCalendarRoot> & SpeedProps & {
  editorFields?: (draft: EventInput) => React.ReactNode
}

export function EventCalendar({ speed, className, children, editorFields, ...props }: EventCalendarProps) {
  const base = cn("@container min-w-0 w-full font-sans text-[13px]", surface)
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
