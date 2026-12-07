<script lang="ts">
  import { css } from "@ui-sdk/core"
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { EventCalendarDetails } from "$lib/components/keyframery/event-calendar"
  import { eventCalendarPress } from "$lib/components/keyframery/event-calendar/styles"
  import { PopoverTitle } from "$lib/components/keyframery/popover"
  import { cn } from "$lib/utils"

  import { useCalendarCopy } from "./calendar-copy"
  import CalendarDetailsActions from "./calendar-details-actions.svelte"
  import { calendarOverlayTime } from "./calendar-overlay-time"

  let { state, model }: { state: EventCalendarState; model: ReturnType<typeof calendarModel> } = $props()
  const copy = useCalendarCopy()
  const event = $derived(model.overlayEvent)
  const calendar = $derived(state.options.calendars?.find((item) => item.id === event?.calendarId))
</script>

{#if event}
  <EventCalendarDetails class="grid gap-3 text-[13px]" style={css({ "--ec-c": calendar?.color ?? "var(--muted-foreground)" })}>
    <div class="flex items-start gap-2.5">
      <span aria-hidden="true" class="mt-[6px] size-2.5 shrink-0 rounded-full bg-[var(--ec-c)]"></span>
      <PopoverTitle class="min-w-0 flex-1 text-[15px] leading-[1.35] font-semibold tracking-[-0.01em] break-words">{event.title}</PopoverTitle>
      <button type="button" aria-label={copy("Close event details")} onclick={() => state.api.setOverlay(null)} class={cn(
        "-me-1.5 -mt-1 inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground", eventCalendarPress)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
    </div>
    <div class="grid gap-1 ps-5">
      <p class="text-[13px] leading-[1.35] font-medium tabular-nums" dir="auto">{calendarOverlayTime(event, state.timeZone, model.locale, state.options.hourCycle, copy)}{#if !event.allDay}<span class="ms-1.5 text-xs font-normal text-muted-foreground">{model.zoneLabel}</span>{/if}</p>
    </div>
    {#if calendar}
      <div class="flex flex-wrap gap-1.5 ps-5">
        <span class="inline-flex h-6 items-center rounded-full bg-accent px-2.5 text-[11.5px] font-medium text-muted-foreground"><bdi>{calendar.label}</bdi></span>
      </div>
    {/if}
    <div data-agent-hidden="" class="grid gap-2 ps-5 empty:hidden">
      {#if event.location}<p>{event.location}</p>{/if}
      {#if event.description}<p class="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>{/if}
      {#if event.guests?.length}<ul class="grid gap-1">{#each event.guests as guest (guest.id)}<li><bdi>{guest.label}</bdi></li>{/each}</ul>{/if}
    </div>
    {#if state.options.editable !== false}<CalendarDetailsActions {state} {model} {event} />{/if}
  </EventCalendarDetails>
{/if}
