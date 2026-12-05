import { createParts, type PrimitiveHandle } from "@ui-sdk/vue/primitive"
import { computed, inject, type ComputedRef, type InjectionKey } from "vue"

import { kanban, type KanbanState } from "@/components/keyframery/core/kanban-core"
import { cn } from "@/lib/utils"

export const parts = createParts(kanban, {
  "root": "section",
  "viewport": "div",
  "column": "section",
  "column-header": "header",
  "column-title": "h3",
  "column-count": "span",
  "column-reason": "div",
  "column-handle": "button",
  "collapse-trigger": "button",
  "column-body": "div",
  "list": "ul",
  "card": "li",
  "card-handle": "button",
  "card-title": "span",
  "card-cover": "div",
  "card-meta": "div",
  "card-select": "button",
  "actions": "div",
  "empty": "div",
  "add-trigger": "button",
  "editor": "form",
  "bulk-actions": "div",
  "column-picker": "div",
  "drop-indicator": "div",
  "status": "div",
  "instructions": "p",
})

const button = "inline-flex size-7 shrink-0 items-center justify-center gap-1.5 rounded-[7px] text-muted-foreground hover:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")

export const classes = {
  Root: "relative flex w-full min-w-0 flex-col gap-3 text-sm text-foreground",
  Viewport: "flex min-h-44 min-w-0 items-stretch gap-[var(--kanban-gap,.75rem)] overflow-x-auto overscroll-x-contain px-px pb-2",
  Column: "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.875rem)] p-[var(--kanban-column-padding,.375rem)]",
  ColumnHeader: "flex min-h-[var(--kanban-header-height,2.25rem)] min-w-0 items-center gap-1.5 rounded-[9px] ps-2 pe-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  ColumnTitle: "min-w-0 truncate text-[length:var(--kanban-column-title,.8125rem)] leading-[1.3] font-semibold tracking-tight",
  ColumnCount: "shrink-0 text-[length:var(--kanban-meta-size,.75rem)] leading-[1.3] tabular-nums",
  ColumnReason: "",
  ColumnHandle: cn(handle, "-ms-1 w-5"),
  CollapseTrigger: button,
  ColumnBody: "min-h-20 max-h-[var(--kanban-list-height,24rem)] overflow-y-auto overscroll-y-contain px-px pt-1 pb-1 [scrollbar-width:thin]",
  List: "relative m-0 flex list-none flex-col gap-[var(--kanban-card-gap,.5rem)] p-0",
  Card: "relative flex min-w-0 select-none flex-col gap-[var(--kanban-anatomy-gap,.375rem)] rounded-[var(--kanban-card-radius,.625rem)] text-[color:var(--kanban-card-ink,var(--card-foreground))]",
  CardHandle: cn(handle, "size-6 rounded-[6px]"),
  CardTitle: "line-clamp-2 min-w-0 text-[length:var(--kanban-title-size,.84375rem)] leading-[1.38] font-medium tracking-[-0.005em] wrap-anywhere",
  CardCover: "overflow-hidden rounded-[7px]",
  CardMeta: "min-w-0 text-[length:var(--kanban-meta-size,.75rem)] text-muted-foreground",
  CardSelect: cn(button, "size-6 rounded-[6px] aria-pressed:text-[color:var(--kanban-drop-accent,var(--ring))]"),
  Actions: "",
  Empty: "px-2 py-1 text-start text-[length:var(--kanban-reason-size,.78125rem)] text-muted-foreground",
  AddTrigger: cn(button, "w-auto px-2"),
  Editor: "flex min-w-0 flex-col gap-2",
  BulkActions: "pointer-events-none sticky bottom-3 z-20 flex justify-center",
  ColumnPicker: "hidden min-w-0 items-center gap-2",
  DropIndicator: "pointer-events-none absolute inset-0",
  Status: "text-xs text-muted-foreground empty:hidden data-[save-state=rejected]:text-destructive",
  Instructions: "",
}

export function partAttrs(base: string, attrs: Record<string, unknown>) {
  const className = attrs.class
  return {
    ...attrs,
    class: typeof className === "function" ? (state: unknown) => cn(base, className(state)) : cn(base, className as string),
  }
}

export const kanbanHandleKey: InjectionKey<PrimitiveHandle<typeof kanban>> = Symbol("kf-kanban")

function useKanbanHandle() {
  const handle = inject(kanbanHandleKey)
  if (!handle) throw new Error("Use Kanban parts inside a Kanban.")
  return handle
}

export function useKanban() {
  return useKanbanHandle().api
}

export function useKanbanState(): ComputedRef<KanbanState>
export function useKanbanState<T>(select: (state: KanbanState) => T, equal?: (a: T, b: T) => boolean): ComputedRef<T>
export function useKanbanState<T>(
  select: (state: KanbanState) => T | KanbanState = state => state,
  equal: (a: T | KanbanState, b: T | KanbanState) => boolean = Object.is,
) {
  const handle = useKanbanHandle()
  return computed<T | KanbanState>((previous) => {
    const next = select(handle.state)
    return previous !== undefined && equal(previous, next) ? previous : next
  })
}
