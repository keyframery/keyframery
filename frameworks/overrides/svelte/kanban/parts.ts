import type { PrimitiveHandle } from "@ui-sdk/svelte/primitive"
import { getContext } from "svelte"

import { kanban } from "$lib/components/keyframery/core/kanban-core"
import { cn } from "$lib/utils"

const button = "inline-flex min-h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")

// Keep the React part classes in the same order so user overrides win after cn.
export const partClasses = {
  "viewport": "flex min-h-44 min-w-0 items-stretch gap-[var(--kanban-gap,.875rem)] overflow-x-auto overscroll-x-contain px-px pb-2",
  "column": "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.75rem)] bg-[var(--kanban-column-face,var(--muted))] p-2 shadow-[inset_0_1px_2px_rgb(0_0_0/0.07),inset_0_0_0_1px_rgb(0_0_0/0.035)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.04)]",
  "column-header": "mb-1.5 flex min-h-8 min-w-0 items-center gap-1 rounded-md px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  "column-title": "min-w-0 truncate text-[13px] font-semibold tracking-tight",
  "column-count": "shrink-0 rounded-full bg-background/55 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground tabular-nums data-[wip]:bg-[color-mix(in_srgb,var(--kanban-limit-ink,var(--destructive))_12%,transparent)] data-[wip]:text-[color:var(--kanban-limit-ink,var(--destructive))]",
  "column-handle": handle,
  "collapse-trigger": button,
  "column-body": "min-h-20 max-h-[24rem] overflow-y-auto overscroll-y-contain px-px pb-1 [scrollbar-width:thin]",
  "list": "relative m-0 flex list-none flex-col gap-2 p-0",
  "card": "relative flex min-w-0 flex-col gap-1.5 rounded-[var(--kanban-card-radius,.5625rem)] bg-[var(--kanban-card-face,var(--card))] px-2.5 py-1.5 text-[color:var(--kanban-card-ink,var(--card-foreground))] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]",
  "card-handle": handle,
  "card-title": "line-clamp-2 min-w-0 text-[13px] leading-[1.38] font-medium wrap-anywhere",
  "card-cover": "overflow-hidden rounded-md",
  "card-meta": "min-w-0 text-[11px] text-muted-foreground",
  "card-select": cn(button, "aria-pressed:text-foreground"),
  "empty": "flex min-h-24 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 text-center text-xs text-muted-foreground",
  "add-trigger": cn(button, "mt-1 w-fit justify-start"),
  "editor": "flex min-w-0 flex-col gap-2",
  "bulk-actions": "flex flex-wrap items-center gap-2 rounded-lg border bg-background p-1.5",
  "column-picker": "hidden min-w-0 items-center gap-2",
  "drop-indicator": "pointer-events-none absolute inset-0",
  "status": "text-xs text-muted-foreground empty:hidden data-[save-state=rejected]:text-destructive",
  "instructions": "sr-only",
}

function useKanbanHandle() {
  const handle = getContext<PrimitiveHandle<typeof kanban> | undefined>(kanban)
  if (!handle) throw new Error("Use Kanban parts inside a Kanban.")
  return handle
}

/** The shared controller for a control composed in Kanban. */
export function useKanban() {
  return useKanbanHandle().api
}

/** Subscribe to the board state from a Svelte composition, for example `$board`. */
export function useKanbanState() {
  const { instance } = useKanbanHandle()
  return {
    subscribe(listener: (state: ReturnType<typeof instance.get>) => void) {
      listener(instance.get())
      return instance.subscribe(() => listener(instance.get()))
    },
  }
}
