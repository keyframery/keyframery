import type { PrimitiveHandle } from "@ui-sdk/svelte/primitive"
import { getContext } from "svelte"

import { kanban, type KanbanState } from "$lib/components/keyframery/core/kanban-core"
import { cn } from "$lib/utils"

const button = "inline-flex size-7 shrink-0 items-center justify-center gap-1.5 rounded-[7px] text-muted-foreground hover:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")

// Keep the React part classes in the same order so user overrides win after cn.
export const partClasses = {
  "viewport": "flex min-h-44 min-w-0 items-stretch gap-[var(--kanban-gap,.75rem)] overflow-x-auto overscroll-x-contain px-px pb-2",
  "column": "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.875rem)] p-[var(--kanban-column-padding,.375rem)]",
  "column-header": "flex min-h-[var(--kanban-header-height,2.25rem)] min-w-0 items-center gap-1.5 rounded-[9px] ps-2 pe-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  "column-title": "min-w-0 truncate text-[length:var(--kanban-column-title,.8125rem)] leading-[1.3] font-semibold tracking-tight",
  "column-count": "shrink-0 text-[length:var(--kanban-meta-size,.75rem)] leading-[1.3] tabular-nums",
  "column-handle": cn(handle, "-ms-1 w-5"),
  "collapse-trigger": button,
  "column-body": "min-h-20 max-h-[var(--kanban-list-height,24rem)] overflow-y-auto overscroll-y-contain px-px pt-1 pb-1 [scrollbar-width:thin]",
  "list": "relative m-0 flex list-none flex-col gap-[var(--kanban-card-gap,.5rem)] p-0",
  "card": "relative flex min-w-0 select-none flex-col gap-[var(--kanban-anatomy-gap,.375rem)] rounded-[var(--kanban-card-radius,.625rem)] text-[color:var(--kanban-card-ink,var(--card-foreground))]",
  "card-handle": cn(handle, "size-6 rounded-[6px]"),
  "card-title": "line-clamp-2 min-w-0 text-[length:var(--kanban-title-size,.84375rem)] leading-[1.38] font-medium tracking-[-0.005em] wrap-anywhere",
  "card-cover": "overflow-hidden rounded-[7px]",
  "card-meta": "min-w-0 text-[length:var(--kanban-meta-size,.75rem)] text-muted-foreground",
  "card-select": cn(button, "size-6 rounded-[6px] aria-pressed:text-[color:var(--kanban-drop-accent,var(--ring))]"),
  "actions": undefined,
  "empty": "px-2 py-1 text-start text-[length:var(--kanban-reason-size,.78125rem)] text-muted-foreground",
  "add-trigger": cn(button, "w-auto px-2"),
  "editor": "flex min-w-0 flex-col gap-2",
  "bulk-actions": "pointer-events-none sticky bottom-3 z-20 flex justify-center",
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

const wholeState = (state: KanbanState) => state

/** Subscribe to just the board fields a composition renders, for example `$card`. */
export function useKanbanState(): { subscribe(listener: (value: KanbanState) => void): () => void }
export function useKanbanState<T>(
  select: (state: KanbanState) => T,
  equal?: (a: T, b: T) => boolean,
): { subscribe(listener: (value: T) => void): () => void }
export function useKanbanState<T>(
  select: (state: KanbanState) => T | KanbanState = wholeState,
  equal: (a: T | KanbanState, b: T | KanbanState) => boolean = Object.is,
) {
  const { instance } = useKanbanHandle()
  return {
    subscribe(listener: (value: T | KanbanState) => void) {
      let selection = select(instance.get())
      listener(selection)
      return instance.subscribe(() => {
        const next = select(instance.get())
        if (equal(selection, next)) return
        selection = next
        listener(selection)
      })
    },
  }
}
