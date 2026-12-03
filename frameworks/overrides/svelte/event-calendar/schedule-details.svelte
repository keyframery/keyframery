<script lang="ts">
  import { entryLabel, type EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import { safeLink } from "$lib/components/keyframery/core/event-calendar-date-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import EventCalendarDetails from "./event-calendar-details.svelte"
  import EventCalendarStatus from "./event-calendar-status.svelte"
  import { keyClass, primary } from "./styles"

  let { state, model }: { state: EventCalendarState; model: ReturnType<typeof calendarModel> } = $props()
  const event = $derived(model.overlayEvent)
  const input = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const href = $derived(safeLink(event?.url))
  const editable = $derived(state.options.editable !== false)
  const category = $derived(state.options.categories?.find((item) => item.id === event?.categoryId))
  const calendar = $derived(state.options.calendars?.find((item) => item.id === event?.calendarId))
  const status = $derived(event ? state.options.eventStatuses?.[event.id] : undefined)
</script>

{#if event}
  <EventCalendarDetails class="grid gap-3 text-[13px]">
    {#if category || calendar}<div class="flex flex-wrap gap-1.5 text-[11px] font-medium text-muted-foreground">
      {#if category}<span class="rounded-full bg-accent px-2 py-0.5">{category.label}</span>{/if}
      {#if calendar}<span class="rounded-full bg-accent px-2 py-0.5">{calendar.label}</span>{/if}
    </div>{/if}
    <p class="text-xs text-muted-foreground">{entryLabel({ ...event, title: "" }, state.timeZone, model.locale, state.options.hourCycle).replace(/ · $/, "")}</p>
    {#if !event.allDay && event.timeZone && event.timeZone !== state.timeZone}<p class="text-xs text-muted-foreground">{entryLabel({ ...event, title: "" }, event.timeZone, model.locale, state.options.hourCycle).replace(/ · $/, "")}</p>{/if}
    <div data-agent-hidden="" class="grid gap-2 empty:hidden">
      {#if event.location}<p>{event.location}</p>{/if}
      {#if event.description}<p class="whitespace-pre-wrap break-words text-muted-foreground">{event.description}</p>{/if}
      {#if event.guests?.length}<ul class="grid gap-1">{#each event.guests as guest (guest.id)}<li>{guest.label}</li>{/each}</ul>{/if}
      {#if href}<a {href} class="underline underline-offset-2">Event link</a>{/if}
    </div>
    {#if status}<EventCalendarStatus class="text-xs">{status.message ?? (status.status === "pending" ? "Saving…" : "Couldn't save the event.")}</EventCalendarStatus>{/if}
    {#if editable}<div class="flex flex-wrap gap-2">
      {#if state.options.canEditEvent?.("update", event) !== false}<button type="button" class={primary} onclick={() => state.api.edit(event.id)}>Edit time</button>{/if}
      {#if state.options.canEditEvent?.("move", event) !== false}<button type="button" class={keyClass} onclick={() => state.api.editOnGrid(event.id, "move")}>Move</button>{/if}
      {#if state.options.canEditEvent?.("resize", event) !== false}
        <button type="button" class={keyClass} onclick={() => state.api.editOnGrid(event.id, "start")}>Resize start</button>
        <button type="button" class={keyClass} onclick={() => state.api.editOnGrid(event.id, "end")}>Resize end</button>
      {/if}
      {#if state.options.canEditEvent?.("remove", event) !== false}<button type="button" class={keyClass} onclick={(click) => state.api.requestRemove(event, input(click))}>Delete</button>{/if}
      {#if event.occurrence && state.options.onEditSeriesRequest}<button type="button" class={keyClass} onclick={(click) => state.api.editSeries(event, input(click))}>Edit series</button>{/if}
    </div>{/if}
  </EventCalendarDetails>
{/if}
