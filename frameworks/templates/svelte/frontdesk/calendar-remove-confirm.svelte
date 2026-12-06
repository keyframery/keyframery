<script lang="ts">
  /* Asks before a removal, beside what asked for it: the details' menu, or the event itself; a sheet
     on phones. Cancel has focus, so Enter deletes only from the Delete key itself; Escape goes back. */
  import { css } from "@ui-sdk/core"
  import { untrack } from "svelte"
  import type { EventCalendarState } from "$lib/components/keyframery/core/event-calendar-core"
  import type { calendarModel } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { AlertDialog, AlertDialogContent } from "$lib/components/keyframery/alert-dialog"
  import { cn } from "$lib/utils"
  import CalendarRemoveBody from "./calendar-remove-body.svelte"
  import { anchoredPlace, type Place, type Rectish } from "$lib/components/keyframery/event-calendar/format"

  let { state: calendar, model, anchor, onCancel, returnTo }: {
    state: EventCalendarState; model: ReturnType<typeof calendarModel>; anchor: Rectish
    onCancel?: () => void; returnTo?: () => HTMLElement | null | undefined
  } = $props()
  const overlay = $derived(calendar.overlay?.kind === "remove" ? calendar.overlay : null)
  const sheet = $derived(calendar.compact)
  let keys: HTMLDivElement | null = $state(null)
  let place: Place | null = $state(null)
  $effect(() => {
    if (!overlay || sheet) return
    const panel = keys?.closest<HTMLElement>('[role="alertdialog"]')
    if (!panel) return
    const measure = () => {
      const next = anchoredPlace(anchor, panel)
      const last = untrack(() => place)
      if (!last || last.x !== next.x || last.y !== next.y || last.arrow !== next.arrow) place = next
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
  /* A task later, so the Escape that closes this has already passed the details under it. */
  const close = () => { setTimeout(() => { calendar.api.cancelRemove(); onCancel?.() }) }
</script>

{#if overlay}
  <AlertDialog open onOpenChange={(open: boolean) => { if (!open) close() }}>
    <AlertDialogContent initialFocus={() => keys?.querySelector<HTMLElement>("button") ?? null} finalFocus={returnTo ?? "none"}
      data-side={sheet ? undefined : place?.side} data-presentation={sheet ? "sheet" : "popover"}
      style={css({ "--ec-confirm-x": `${place?.x ?? -9999}px`, "--ec-confirm-y": `${place?.y ?? -9999}px`, "--ec-confirm-arrow": `${place?.arrow ?? 0}px` })}
      class={cn("overflow-visible rounded-[14px] p-4",
        sheet ? "inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-b-none pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))] after:absolute after:top-2 after:left-1/2 after:h-1 after:w-9 after:-translate-x-1/2 after:rounded-full after:bg-foreground/15"
          : "inset-auto start-auto m-0 w-[19rem] [left:var(--ec-confirm-x)] [top:var(--ec-confirm-y)] data-[side=bottom]:origin-top-right data-[side=top]:origin-bottom-right",
      )}>
      {#if !sheet}<span aria-hidden="true" class={cn(
        "absolute left-[calc(var(--ec-confirm-arrow)-6px)] size-3 rotate-45 bg-[var(--alert-dialog-face,var(--popover))]",
        place?.side === "top" ? "-bottom-1.5 shadow-[1px_1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[1px_1px_0_0_rgb(255_255_255/0.08)]"
          : "-top-1.5 shadow-[-1px_-1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[-1px_-1px_0_0_rgb(255_255_255/0.08)]",
      )}></span>{/if}
      <CalendarRemoveBody state={calendar} {model} onCancel={close} bind:keys />
    </AlertDialogContent>
  </AlertDialog>
{/if}
