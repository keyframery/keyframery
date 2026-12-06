<script lang="ts">
  /* Edit and Move stay one press away; the rarer actions sit in a menu, with Delete last. */
  import type { CalendarEvent, EventCalendarOptions, EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { useCalendarCopy } from "./calendar-copy"
  import CalendarRemoveConfirm from "./calendar-remove-confirm.svelte"

  let { state: calendar, model, event }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; event: CalendarEvent
  } = $props()
  const copy = useCalendarCopy()
  let row: HTMLDivElement | null = $state(null)
  const can = (kind: Parameters<NonNullable<EventCalendarOptions["canEditEvent"]>>[0]) => calendar.options.canEditEvent?.(kind, event) !== false
  const hasMore = $derived(can("resize") || can("remove"))
  const removing = $derived(calendar.overlay?.kind === "remove" && calendar.overlay.from === "details" && !calendar.compact)
  const input = (nativeEvent: Event) => ({ reason: "event-press", event: nativeEvent })
  const more = () => row?.querySelector<HTMLElement>('[data-slot="menu-trigger"]') ?? null
  const anchor = { getBoundingClientRect: () => more()?.getBoundingClientRect() ?? new DOMRect() }
</script>

<!-- Under a heading, the actions start on the same edge as the time and chips. -->
<div bind:this={row} class="ms-5 flex flex-wrap items-center gap-2 border-t border-border pt-3">
  {#if can("update")}<Button type="button" variant="primary" size="sm" onclick={() => calendar.api.edit(event.id)}>{copy("Edit")}</Button>{/if}
  {#if can("move")}<Button type="button" size="sm" onclick={() => calendar.api.editOnGrid(event.id, "move")}>{copy("Move")}</Button>{/if}
  {#if hasMore}<Menu>
    <MenuTrigger data-calendar-more-actions="" aria-label={copy("More actions for {title}", { title: event.title })} class="ms-auto h-7 w-7 px-0"><span aria-hidden="true" class="text-base leading-none">⋯</span></MenuTrigger>
    <MenuContent align="end" class="w-48">
      {#if can("resize")}
        <MenuItem value="start" onSelect={() => calendar.api.editOnGrid(event.id, "start")}>{copy("Change start")}</MenuItem>
        <MenuItem value="end" onSelect={() => calendar.api.editOnGrid(event.id, "end")}>{copy("Change end")}</MenuItem>
      {/if}
      {#if can("remove")}
        <MenuSeparator />
        <MenuItem value="delete" class="text-destructive" onSelect={(select: Event) => calendar.api.requestRemove(event, input(select), "details")}>{copy("Delete")}</MenuItem>
      {/if}
    </MenuContent>
  </Menu>{/if}
  {#if removing}<CalendarRemoveConfirm state={calendar} {model} {anchor} returnTo={more}
    onCancel={() => requestAnimationFrame(() => more()?.focus())} />{/if}
</div>
