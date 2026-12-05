"use client"

/* Theming variables:
   --kanban-column-face (muted), --kanban-card-face (card), --kanban-card-ink (card-foreground),
   --kanban-drop-accent (ring), --kanban-limit-ink (destructive), --kanban-column-width (18rem),
   --kanban-gap (.875rem) and --kanban-radius (.75rem). */

import type * as React from "react"
import { Kanban as KanbanPrimitive, styledKanbanPart, type KanbanRootProps } from "@/components/primitives/kanban"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

export type * from "@/components/primitives/kanban"
export { useKanban, useKanbanState, visibleKanbanCards } from "@/components/primitives/kanban"

const styles = `
[data-slot=kanban] {
  container: kf-kanban / inline-size;
  --kanban-card-radius: calc(var(--kanban-radius,.75rem) * .75);
}
.dark [data-slot=kanban], .dark [data-drag-preview][data-kanban-preview] {
  --kanban-card-default: color-mix(in srgb,var(--card) 93%,var(--foreground));
}
[data-slot=kanban-card] {
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
}
[data-slot=kanban-viewport] {
  --kanban-single-column: 0;
  scrollbar-width: thin;
}
[data-slot=kanban-column] {
  flex: 0 0 min(var(--kanban-column-width,18rem), 100%);
  order: var(--kanban-column-order,0);
}
[data-slot=kanban-column][data-collapsed] { flex-basis: 4rem; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-header] { flex-direction: column; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-title] { writing-mode: vertical-rl; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-actions] { margin: 0; flex-direction: column; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-count] { max-width: 100%; }
[data-slot=kanban-column][data-drop-state=blocked] { outline: 1px solid var(--kanban-limit-ink,var(--destructive)); outline-offset: -2px; }
[data-slot=kanban-column][data-drop-state=valid][data-collapsed] { outline: 2px solid var(--kanban-drop-accent,var(--ring)); outline-offset: -2px; }
[data-slot=kanban-list][data-windowed] {
  block-size: var(--kanban-list-size);
  display: block;
}
[data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] {
  position: absolute;
  inset-inline: 0;
  inset-block-start: var(--kanban-card-offset);
}
[data-slot=kanban-card][data-drop-before]::before, [data-slot=kanban-drop-indicator][data-drop-end]::before {
  content: "";
  display: block;
  position: absolute;
  inset-inline: 0;
  inset-block-start: -4px;
  block-size: 2px;
  background: var(--kanban-drop-accent,var(--ring));
  border-radius: 99px;
  pointer-events: none;
}
[data-slot=kanban-drop-indicator][data-drop-end]::before { inset: auto .5rem .5rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-list] { gap: .35rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-card] { padding: .45rem .55rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-column] {
  background: color-mix(in srgb, var(--kanban-column-face,var(--muted)) 36%, transparent);
}
[data-slot=kanban-card][data-selected] {
  background: color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 13%,var(--kanban-card-face,var(--kanban-card-default,var(--card))));
  outline: 1px solid color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 45%,transparent);
}
[data-slot=kanban-card][data-dragging] { opacity: .35; }
[data-drag-preview][data-kanban-preview] {
  overflow: hidden;
  padding: .75rem;
  max-inline-size: min(18rem,calc(100vw - 2rem));
  max-block-size: 5.5rem;
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
  color: var(--kanban-card-ink,var(--card-foreground));
  border-radius: calc(var(--kanban-radius,.75rem) * .75);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 12%), 0 14px 30px -10px rgb(0 0 0 / 35%);
  font-size: .875rem;
  font-weight: 550;
}
@container kf-kanban (width <= 580px) {
  [data-slot=kanban-viewport] { --kanban-single-column: 1; }
  [data-slot=kanban-column-picker] { display: flex; }
  [data-slot=kanban-column]:not([data-mobile-active]) { display: none; }
  [data-slot=kanban-column][data-mobile-active] { flex-basis: 100%; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-header] { flex-direction: row; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-title] { writing-mode: horizontal-tb; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-actions] { margin-inline-start: auto; flex-direction: row; }
}
`

const button = "inline-flex min-h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")

export function Kanban({ speed, className, ...props }: KanbanRootProps & SpeedProps) {
  const base = "relative flex w-full min-w-0 flex-col gap-3 text-sm text-foreground"
  return (
    <Speed speed={speed}>
      <style href="kf-kanban" precedence="default">{styles}</style>
      <KanbanPrimitive {...props} className={typeof className === "function" ? state => cn(base, className(state)) : cn(base, className)} />
    </Speed>
  )
}

export const KanbanViewport = styledKanbanPart("viewport", "div", "flex min-h-44 min-w-0 items-stretch gap-[var(--kanban-gap,.875rem)] overflow-x-auto overscroll-x-contain px-px pb-2")
export const KanbanColumn = styledKanbanPart("column", "section", "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.75rem)] bg-[var(--kanban-column-face,var(--muted))] p-2 shadow-[inset_0_1px_2px_rgb(0_0_0/0.07),inset_0_0_0_1px_rgb(0_0_0/0.035)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.04)]")
export const KanbanColumnHeader = styledKanbanPart("column-header", "header", "mb-1.5 flex min-h-8 min-w-0 items-center gap-1 rounded-md px-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2")
export const KanbanColumnTitle = styledKanbanPart("column-title", "h3", "min-w-0 truncate text-[13px] font-semibold tracking-tight", state => state.text)
export const KanbanColumnCount = styledKanbanPart("column-count", "span", "shrink-0 rounded-full bg-background/55 px-1.5 py-0.5 text-[10px] leading-tight text-muted-foreground tabular-nums data-[wip]:bg-[color-mix(in_srgb,var(--kanban-limit-ink,var(--destructive))_12%,transparent)] data-[wip]:text-[color:var(--kanban-limit-ink,var(--destructive))]", state => state.text)
export const KanbanColumnHandle = styledKanbanPart("column-handle", "button", handle)
export const KanbanCollapseTrigger = styledKanbanPart("collapse-trigger", "button", button)
export const KanbanColumnBody = styledKanbanPart("column-body", "div", "min-h-20 max-h-[24rem] overflow-y-auto overscroll-y-contain px-px pb-1 [scrollbar-width:thin]")
export const KanbanList = styledKanbanPart("list", "ul", "relative m-0 flex list-none flex-col gap-2 p-0")
export const KanbanCard = styledKanbanPart("card", "li", "relative flex min-w-0 flex-col gap-1.5 rounded-[var(--kanban-card-radius,.5625rem)] bg-[var(--kanban-card-face,var(--card))] px-2.5 py-1.5 text-[color:var(--kanban-card-ink,var(--card-foreground))] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]")
export const KanbanCardHandle = styledKanbanPart("card-handle", "button", handle)
export const KanbanCardTitle = styledKanbanPart("card-title", "span", "line-clamp-2 min-w-0 text-[13px] leading-[1.38] font-medium wrap-anywhere", state => state.text)
export const KanbanCardCover = styledKanbanPart("card-cover", "div", "overflow-hidden rounded-md")
export const KanbanCardMeta = styledKanbanPart("card-meta", "div", "min-w-0 text-[11px] text-muted-foreground")
export const KanbanCardSelect = styledKanbanPart("card-select", "button", cn(button, "aria-pressed:text-foreground"))
export const KanbanActions = styledKanbanPart("actions", "div")
export const KanbanEmpty = styledKanbanPart("empty", "div", "flex min-h-24 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 text-center text-xs text-muted-foreground")
export const KanbanAddTrigger = styledKanbanPart("add-trigger", "button", cn(button, "mt-1 w-fit justify-start"))
export const KanbanEditor = styledKanbanPart("editor", "form", "flex min-w-0 flex-col gap-2")
export const KanbanBulkActions = styledKanbanPart("bulk-actions", "div", "flex flex-wrap items-center gap-2 rounded-lg border bg-background p-1.5")
export const KanbanColumnPicker = styledKanbanPart("column-picker", "div", "hidden min-w-0 items-center gap-2")
export const KanbanDropIndicator = styledKanbanPart("drop-indicator", "div", "pointer-events-none absolute inset-0")
export const KanbanStatus = styledKanbanPart("status", "div", "text-xs text-muted-foreground empty:hidden data-[save-state=rejected]:text-destructive", state => state.text)

export type KanbanProps = React.ComponentProps<typeof Kanban>
