<script lang="ts">
  /* Colour and title, the time, the calendar and category, then what you can do. */
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import { safeLink } from "$lib/components/keyframery/core/event-calendar-date-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { PopoverTitle } from "$lib/components/keyframery/popover"
  import { cn } from "$lib/utils"
  import EventCalendarDetails from "./event-calendar-details.svelte"
  import EventCalendarStatus from "./event-calendar-status.svelte"
  import ScheduleDetailsActions from "./schedule-details-actions.svelte"
  import { longWhen, when } from "./format"
  import { eventCalendarPress } from "./styles"

  let { state, model, titled = false, onClose, inlineRemove = false }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>
    /** Title the details with the popover's own title, a close key beside it. */
    titled?: boolean; onClose?: () => void; inlineRemove?: boolean
  } = $props()
  const event = $derived(model.overlayEvent)
  const href = $derived(safeLink(event?.url))
  const category = $derived(state.options.categories?.find((item) => item.id === event?.categoryId))
  const calendar = $derived(state.options.calendars?.find((item) => item.id === event?.calendarId))
  const status = $derived(event ? state.options.eventStatuses?.[event.id] : undefined)
  const sourceZone = $derived(event && !event.allDay && event.timeZone && event.timeZone !== state.timeZone ? event.timeZone : undefined)
</script>

{#if event}
  <EventCalendarDetails class="grid gap-3 text-[13px]" style={css({ "--ec-c": category?.color ?? calendar?.color ?? "var(--muted-foreground)" })}>
    {#if titled}<div class="flex items-start gap-2.5">
      <span aria-hidden="true" class="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]"></span>
      <PopoverTitle class="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{event.title}</PopoverTitle>
      {#if onClose}<button type="button" aria-label="Close event details" onclick={onClose} class={cn(
        "-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>{/if}
    </div>{/if}
    <div class={cn("grid gap-1", titled && "ps-5")}>
      <p class="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{longWhen(event, state.timeZone, model.locale, state.options.hourCycle)}{#if !event.allDay}<span class="ms-1.5 text-xs font-normal text-muted-foreground">{model.zoneLabel}</span>{/if}</p>
      {#if sourceZone}<p class="text-xs text-muted-foreground tabular-nums" dir="auto">{when(event, sourceZone, model.locale, state.options.hourCycle)} · {sourceZone.split("/").pop()?.replaceAll("_", " ")}</p>{/if}
    </div>
    {#if category || calendar}<div class={cn("flex flex-wrap gap-1.5", titled && "ps-5")}>
      {#if calendar}<span class="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground">{calendar.label}</span>{/if}
      {#if category}<span class="inline-flex h-6 items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--ec-c)_14%,transparent)] px-2.5 text-[11.5px] font-medium text-[color:color-mix(in_oklab,var(--ec-c)_60%,var(--foreground))]">
        <span aria-hidden="true" class="size-1.5 rounded-full bg-[var(--ec-c)]"></span>{category.label}</span>{/if}
    </div>{/if}
    <div data-agent-hidden="" class={cn("grid gap-2 empty:hidden", titled && "ps-5")}>{#if event.location}<p>{event.location}</p>{/if}{#if event.description}<p class="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>{/if}{#if event.guests?.length}<ul class="grid gap-1">{#each event.guests as guest (guest.id)}<li>{guest.label}</li>{/each}</ul>{/if}{#if href}<a {href} class="underline underline-offset-2">Event link</a>{/if}</div>
    {#if status}<EventCalendarStatus class="text-xs">{status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.")}</EventCalendarStatus>{/if}
    {#if state.options.editable !== false}<ScheduleDetailsActions {state} {model} {event} indent={titled} {inlineRemove} />{/if}
  </EventCalendarDetails>
{/if}
