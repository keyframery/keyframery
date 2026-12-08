<script module lang="ts">
  import type { Snippet } from "svelte"
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type EventCalendarProps = EventCalendarOptions & PartProps<SdkPartProps<"section", StateOf<typeof eventCalendar, "root">>> & SpeedProps & {
    editorFields?: Snippet<[EventInput]>
  }
</script>

<script lang="ts">
  import { onDestroy, setContext, untrack } from "svelte"
  import { createSubscriber } from "svelte/reactivity"
  import { Part, usePart, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
  import { eventCalendar, type EventCalendarOptions, type EventCalendarState, type EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import ScheduleContent from "./schedule-content.svelte"
  import { accentDefaults, surface } from "./styles"

  let {
    speed, class: className, style, children: content, editorFields,
    events, defaultEvents, onEventsChange, view = $bindable(),
    defaultView, onViewChange, date = $bindable(), defaultDate,
    onDateChange, selectedEventId = $bindable(), defaultSelectedEventId, onSelectedEventIdChange,
    visibleCalendarIds = $bindable(), defaultVisibleCalendarIds, onVisibleCalendarIdsChange, label,
    timeZone, locale, hourCycle, weekStartsOn,
    availableViews, calendars, categories, workingHours,
    backgroundRanges, minDate, maxDate, initialScrollTime,
    snapMinutes, defaultDurationMinutes, agendaDays, eventLimit, monthEventLimit, monthOverflow,
    timeEventLimit, showNow, showWeekends, showWeekNumbers,
    fixedWeeks, allowOverlap, editable, density,
    presentation, busy, initialNow, eventStatuses,
    validate, canEditEvent, getEventId, eventFilter,
    onVisibleRangeChange, onEventActivate, onEditSeriesRequest, agentEventLabel,
    ...rest
  }: EventCalendarProps = $props()

  const id = $props.id()
  useSpeed(() => speed)

  function options(): EventCalendarOptions & { id: string } {
    return {
      id: "ui-sdk-" + id,
      events, defaultEvents, onEventsChange, view, defaultView,
      date, defaultDate, selectedEventId, defaultSelectedEventId, visibleCalendarIds,
      defaultVisibleCalendarIds, label, timeZone, locale, hourCycle,
      weekStartsOn, availableViews, calendars, categories, workingHours,
      backgroundRanges, minDate, maxDate, initialScrollTime, snapMinutes,
      defaultDurationMinutes, agendaDays, eventLimit, monthEventLimit, monthOverflow, timeEventLimit, showNow,
      showWeekends, showWeekNumbers, fixedWeeks, allowOverlap, editable,
      density, presentation, busy, initialNow, eventStatuses,
      validate, canEditEvent, getEventId, eventFilter, onVisibleRangeChange,
      onEventActivate, onEditSeriesRequest, agentEventLabel,
      onViewChange(next, details) {
        onViewChange?.(next, details)
        if (!details.canceled && !onViewChange) view = next
      },
      onDateChange(next, details) {
        onDateChange?.(next, details)
        if (!details.canceled && !onDateChange) date = next
      },
      onSelectedEventIdChange(next, details) {
        onSelectedEventIdChange?.(next, details)
        if (!details.canceled && !onSelectedEventIdChange) selectedEventId = next
      },
      onVisibleCalendarIdsChange(next, details) {
        onVisibleCalendarIdsChange?.(next, details)
        if (!details.canceled && !onVisibleCalendarIdsChange) visibleCalendarIds = next
      },
    }
  }

  // Commit a snapshot on prop changes. The SDK reads this same object during derived-state updates.
  const instance = eventCalendar(untrack(options))
  const handle: PrimitiveHandle<typeof eventCalendar> = {
    instance,
    get api() { return instance.api },
    get state() { return instance.get() },
    controls(key) { return options()[key as keyof EventCalendarOptions] !== undefined },
  }
  setContext(eventCalendar, handle)
  const root = usePart(handle, "root")
  $effect.pre(() => {
    const next = options()
    untrack(() => instance.setOptions(next))
  })
  onDestroy(() => instance.destroy())
  /* The schedule reads the whole state, nested options included, so it follows every change
     rather than the keys a snippet happened to read last. */
  const track = createSubscriber((update) => instance.subscribe(update))
  let seen: unknown
  let current: EventCalendarState
  const live = () => {
    track()
    const raw = instance.get()
    /* The root part's own state: the instance's, with its api. */
    if (raw !== seen) current = { ...raw, api: instance.api } as EventCalendarState
    seen = raw
    return current
  }
</script>

{#snippet renderContent(state: EventCalendarState)}
  {#if content}
    {@render content(state)}
  {:else}
    <ScheduleContent state={live()} {editorFields} {events} {eventFilter} />
  {/if}
{/snippet}

{#if root.present}
  <Part tag="section" part={root} props={{
    ...rest,
    class: cn("@container min-w-0 w-full font-sans text-[13px]", accentDefaults, surface, className),
    style: withSpeedStyle(style, speedValue(speed)),
    children: renderContent,
  }} />
{/if}

<style>
:global {
@keyframes kf-event-period {
  from { opacity: 0; translate: var(--event-calendar-direction-rtl,var(--event-calendar-direction,0px)) 0; filter: blur(calc(6px * var(--kf-flourish,1))); }
}
@keyframes kf-event-view {
  from { opacity: 0; translate: 0 calc(4px + 4px * var(--kf-flourish,1)); filter: blur(calc(3px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar"] [data-period-motion="forward"] {
  --event-calendar-direction: calc(8px + 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion="backward"] {
  --event-calendar-direction: calc(-8px - 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion]:dir(rtl) { --event-calendar-direction-rtl: calc(-1 * var(--event-calendar-direction,0px)); }
[data-slot="event-calendar"] :is([data-period-motion="forward"], [data-period-motion="backward"]) {
  animation: kf-event-period calc(460ms * var(--kf-speed,1)) var(--ease-spring) both;
}
[data-slot="event-calendar"] [data-period-motion="view"] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
/* Picking an event up: it rises to its lifted scale and shadow, calm in Subtle, with a little overshoot in Springy. */
@keyframes kf-event-lift {
  from { scale: 1; box-shadow: 0 0 0 0 transparent; }
}
[data-slot="event-calendar-event"][data-drag-preview] {
  animation: kf-event-lift calc(180ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* Removing: the card collapses where it stood and fades; the cards beside it glide into the room it
   leaves. Undo plays the same collapse in reverse. Subtle keeps only the fade and the glide. */
@keyframes kf-event-leave {
  to { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
@keyframes kf-event-enter {
  from { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar-leaving"] {
  pointer-events: none; transform-origin: 50% 0;
  animation: kf-event-leave calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar-event"][data-entering] {
  transform-origin: 50% 0;
  animation: kf-event-enter calc(320ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* On a phone the delete question and the details trade places inside one sheet. */
[data-ec-swap] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] {
  transition-property: inset-inline-start, width, top, height, opacity, background-color;
  transition-duration: calc(320ms * var(--kf-speed,1));
  transition-timing-function: var(--ease-house);
}
@media (prefers-reduced-motion: reduce) {
  [data-slot="event-calendar"] [data-period-motion],
  [data-slot="event-calendar-event"][data-drag-preview],
  [data-slot="event-calendar-event"][data-entering],
  [data-slot="event-calendar-leaving"],
  [data-ec-swap] { animation: none; }
  [data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] { transition: none; }
}
}
</style>
