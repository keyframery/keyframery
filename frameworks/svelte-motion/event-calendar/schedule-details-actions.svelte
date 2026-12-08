<script lang="ts">
  /* Edit and Move stay one press away; the rarer actions sit in a menu, with Delete last. */
  import type { CalendarEvent, EventCalendarOptions, EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"
  import ScheduleRemoveConfirm from "./schedule-remove-confirm.svelte"

  let { state: calendar, model, event, indent = false, inlineRemove = false }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; event: CalendarEvent; indent?: boolean; inlineRemove?: boolean
  } = $props()
  let row: HTMLDivElement | null = $state(null)
  const can = (kind: Parameters<NonNullable<EventCalendarOptions["canEditEvent"]>>[0]) => calendar.options.canEditEvent?.(kind, event) !== false
  const series = $derived(Boolean(event.occurrence && calendar.options.onEditSeriesRequest))
  const hasMore = $derived(can("resize") || can("remove") || series)
  const removing = $derived(calendar.overlay?.kind === "remove" && calendar.overlay.from === "details")
  const input = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const more = () => row?.querySelector<HTMLElement>('[data-slot="menu-trigger"]') ?? null
  const anchor = { getBoundingClientRect: () => more()?.getBoundingClientRect() ?? new DOMRect() }
</script>

<!-- Under a heading, the actions start on the same edge as the time and chips. -->
<div bind:this={row} class={cn("flex flex-wrap items-center gap-2 border-t border-border pt-3", indent && "ms-5")}>
  {#if can("update")}<Button type="button" variant="primary" size="sm" onclick={() => calendar.api.edit(event.id)}>Edit</Button>{/if}
  {#if can("move")}<Button type="button" size="sm" onclick={() => calendar.api.editOnGrid(event.id, "move")}>Move</Button>{/if}
  {#if hasMore}<Menu>
    <MenuTrigger aria-label={`More actions for ${event.title}`} class="ms-auto h-7 w-7 px-0"><span aria-hidden="true" class="text-base leading-none">⋯</span></MenuTrigger>
    <MenuContent align="end" class="w-48">
      {#if can("resize")}
        <MenuItem value="start" onSelect={() => calendar.api.editOnGrid(event.id, "start")}>Change start</MenuItem>
        <MenuItem value="end" onSelect={() => calendar.api.editOnGrid(event.id, "end")}>Change end</MenuItem>
      {/if}
      {#if series}<MenuItem value="series" onSelect={(select: Event) => calendar.api.editSeries(event, input(select))}>Edit series</MenuItem>{/if}
      {#if can("remove")}
        <MenuSeparator />
        <MenuItem value="delete" class="text-destructive" onSelect={(select: Event) => calendar.api.requestRemove(event, input(select), "details")}>Delete</MenuItem>
      {/if}
    </MenuContent>
  </Menu>{/if}
  {#if removing && !inlineRemove}<ScheduleRemoveConfirm state={calendar} {model} {anchor} returnTo={more}
    onCancel={() => requestAnimationFrame(() => more()?.focus())} />{/if}
</div>
