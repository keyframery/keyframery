import { createParts, type PrimitiveHandle } from "@ui-sdk/vue/primitive"
import { computed, inject, type InjectionKey } from "vue"

import { kanban } from "@/components/keyframery/core/kanban-core"
import { cn } from "@/lib/utils"

export const parts = createParts(kanban, {
  "root": "section",
  "viewport": "div",
  "column": "section",
  "column-header": "header",
  "column-title": "h3",
  "column-count": "span",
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

const button = "inline-flex min-h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")

export const classes = {
  Root: "relative flex w-full min-w-0 flex-col gap-3 text-sm text-foreground",
  Viewport: "flex min-h-44 min-w-0 items-stretch gap-[var(--kanban-gap,.875rem)] overflow-x-auto overscroll-x-contain px-px pb-2",
  Column: "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.75rem)] bg-[var(--kanban-column-face,var(--muted))] p-2 shadow-[inset_0_1px_2px_rgb(0_0_0/0.07),inset_0_0_0_1px_rgb(0_0_0/0.035)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.04)]",
  ColumnHeader: "mb-1.5 flex min-h-8 min-w-0 items-center gap-1 rounded-md px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  ColumnTitle: "min-w-0 truncate text-[13px] font-semibold tracking-tight",
  ColumnCount: "shrink-0 rounded-full bg-background/55 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground tabular-nums data-[wip]:bg-[color-mix(in_srgb,var(--kanban-limit-ink,var(--destructive))_12%,transparent)] data-[wip]:text-[color:var(--kanban-limit-ink,var(--destructive))]",
  ColumnHandle: handle,
  CollapseTrigger: button,
  ColumnBody: "min-h-20 max-h-[24rem] overflow-y-auto overscroll-y-contain px-px pb-1 [scrollbar-width:thin]",
  List: "relative m-0 flex list-none flex-col gap-2 p-0",
  Card: "relative flex min-w-0 flex-col gap-1.5 rounded-[var(--kanban-card-radius,.5625rem)] bg-[var(--kanban-card-face,var(--card))] px-2.5 py-1.5 text-[color:var(--kanban-card-ink,var(--card-foreground))] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]",
  CardHandle: handle,
  CardTitle: "line-clamp-2 min-w-0 text-[13px] leading-[1.38] font-medium wrap-anywhere",
  CardCover: "overflow-hidden rounded-md",
  CardMeta: "min-w-0 text-[11px] text-muted-foreground",
  CardSelect: cn(button, "aria-pressed:text-foreground"),
  Actions: "",
  Empty: "flex min-h-24 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 text-center text-xs text-muted-foreground",
  AddTrigger: cn(button, "mt-1 w-fit justify-start"),
  Editor: "flex min-w-0 flex-col gap-2",
  BulkActions: "flex flex-wrap items-center gap-2 rounded-lg border bg-background p-1.5",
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

export function useKanbanState() {
  const handle = useKanbanHandle()
  return computed(() => handle.state)
}
