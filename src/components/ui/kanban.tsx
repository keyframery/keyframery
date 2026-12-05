"use client"

/* Theming variables:
   --kanban-column-face (muted), --kanban-card-face (card), --kanban-card-ink (card-foreground),
   --kanban-drop-accent (ring), --kanban-limit-ink (destructive), --kanban-count-ink (muted-foreground),
   --kanban-placeholder (a soft tint of the drop accent), --kanban-column-width (18rem),
   --kanban-gap (.875rem), --kanban-radius (.875rem), --kanban-card-radius (.625rem),
   --kanban-card-padding (.75rem) and --kanban-chrome-rest (0: card controls show on intent; 1: always). */

import type * as React from "react"
import { Kanban as KanbanPrimitive, kanbanCountText, kanbanReasonText, styledKanbanPart, type KanbanRootProps } from "@/components/primitives/kanban"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

export type * from "@/components/primitives/kanban"
export { kanbanProjection, useKanban, useKanbanState, visibleKanbanCards } from "@/components/primitives/kanban"

const styles = `
[data-slot=kanban] {
  container: kf-kanban / inline-size;
  --kanban-card-gap: .5rem;
  --kanban-accent: var(--kanban-drop-accent,var(--ring));
  --kanban-limit: var(--kanban-limit-ink,var(--destructive));
  --kanban-slot: var(--kanban-placeholder,color-mix(in oklab,var(--kanban-accent) 9%,transparent));
}
.dark [data-slot=kanban], .dark [data-drag-preview][data-kanban-preview] {
  --kanban-card-default: color-mix(in oklab,var(--card) 92%,var(--foreground));
}
[data-motion=springy], [data-motion=playful] { --kanban-tilt: 1.5deg; }

/* Columns: a quiet well; the cards are the keys that sit in it. */
[data-slot=kanban-viewport] { --kanban-single-column: 0; scrollbar-width: thin; }
[data-slot=kanban-column] {
  flex: 0 0 min(var(--kanban-column-width,18rem), 100%);
  order: var(--kanban-column-order,0);
  background: color-mix(in oklab,var(--kanban-column-face,var(--muted)) 62%,transparent);
  transition: opacity calc(160ms*var(--kf-speed,1)) var(--ease-house), box-shadow calc(160ms*var(--kf-speed,1)) var(--ease-house), background-color calc(160ms*var(--kf-speed,1)) var(--ease-house);
}
.dark [data-slot=kanban-column] { background: color-mix(in oklab,var(--kanban-column-face,var(--muted)) 46%,transparent); }
[data-slot=kanban-column][data-drop-state=valid] {
  box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 28%,transparent);
}
[data-slot=kanban-column][data-drop-state=blocked] {
  opacity: .72;
  cursor: not-allowed;
  box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-limit) 30%,transparent);
}
[data-slot=kanban-column][data-collapsed] { flex-basis: 2.75rem; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-header] { flex-direction: column; align-items: center; padding-block: .25rem; gap: .5rem; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-title] { writing-mode: vertical-rl; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-actions] { margin: 0; flex-direction: column; }
[data-slot=kanban-column][data-collapsed] [data-kanban-header-extra] { display: none; }

/* Header chrome waits for intent: the grip and collapse show on hover, focus, or touch. */
[data-slot=kanban-column-header] [data-kanban-intent] { opacity: 0; transition: opacity calc(120ms*var(--kf-speed,1)) var(--ease-house); }
[data-slot=kanban-column]:hover [data-kanban-intent], [data-slot=kanban-column-header]:focus-within [data-kanban-intent],
[data-slot=kanban-column][data-collapsed] [data-kanban-intent] { opacity: 1; }

/* Counts: full is a quiet weight step; over the limit takes the destructive ink. */
[data-slot=kanban-column-count] { color: var(--kanban-count-ink,var(--muted-foreground)); transition: color calc(140ms*var(--kf-speed,1)) var(--ease-house); }
[data-slot=kanban-column-count][data-wip=full] { color: var(--foreground); font-weight: 600; }
[data-slot=kanban-column-count][data-wip=over] { color: var(--kanban-limit); font-weight: 600; }

/* The reason a drop is over or blocked, said next to the count it is about. */
[data-slot=kanban-column-reason] {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows calc(140ms*var(--kf-speed,1)) var(--ease-house), opacity calc(140ms*var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-column-reason][data-open] {
  grid-template-rows: 1fr;
  opacity: 1;
  transition-duration: calc(220ms*var(--kf-speed,1));
}
[data-slot=kanban-column-reason] > span {
  overflow: hidden;
  min-height: 0;
}
[data-slot=kanban-column-reason] > span > span {
  display: block;
  margin: 0 .25rem .375rem;
  padding: .3125rem .5rem;
  border-radius: .5rem;
  font-size: 12px;
  line-height: 1.35;
  font-weight: 500;
  color: var(--kanban-limit);
  background: color-mix(in oklab,var(--kanban-limit) 9%,transparent);
  box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-limit) 16%,transparent);
}

/* Cards */
[data-slot=kanban-card] {
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
  padding: var(--kanban-card-padding,.75rem);
  transition: box-shadow calc(140ms*var(--kf-speed,1)) var(--ease-house), opacity calc(140ms*var(--kf-speed,1)) var(--ease-house), background-color calc(140ms*var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban] [data-slot=kanban-card]:not([data-dragging]):hover {
  box-shadow: 0 0 0 1px rgb(0 0 0/.09), 0 1px 1px rgb(0 0 0/.05), 0 6px 14px -6px rgb(0 0 0/.16);
}
.dark [data-slot=kanban] [data-slot=kanban-card]:not([data-dragging]):hover {
  box-shadow: 0 0 0 1px rgb(255 255 255/.11), inset 0 1px 0 rgb(255 255 255/.08), 0 6px 14px -6px rgb(0 0 0/.7);
}
[data-slot=kanban-card][data-selected] {
  box-shadow: inset 0 0 0 1.5px var(--kanban-accent), 0 1px 2px rgb(0 0 0/.06) !important;
}
[data-slot=kanban-card] [data-kanban-chrome] {
  opacity: var(--kanban-chrome-rest,0);
  transition: opacity calc(120ms*var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-card]:hover [data-kanban-chrome], [data-slot=kanban-card]:focus-within [data-kanban-chrome],
[data-slot=kanban-card][data-selected] [data-kanban-chrome], [data-slot=kanban][data-selecting] [data-kanban-chrome],
[data-slot=kanban-card] [data-kanban-chrome]:has([data-popup-open],[aria-expanded=true]) { opacity: 1; }
@media (pointer: coarse) { [data-slot=kanban-card] [data-kanban-chrome] { opacity: 1; } }

/* A card being dragged leaves its slot behind; a keyboard move lifts it where it is. */
[data-slot=kanban-card][data-dragging=pointer] {
  background: var(--kanban-slot);
  box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 30%,transparent) !important;
}
[data-slot=kanban-card][data-dragging=pointer] > * { visibility: hidden; }
[data-slot=kanban-card][data-dragging=keyboard] {
  z-index: 2;
  scale: 1.02;
  box-shadow: 0 0 0 1.5px var(--kanban-accent), 0 2px 6px -2px rgb(0 0 0/.1), 0 14px 30px -10px rgb(0 0 0/.24) !important;
  transition: scale calc(220ms*var(--kf-speed,1)) var(--ease-spring), box-shadow calc(160ms*var(--kf-speed,1)) var(--ease-house);
}
.dark [data-slot=kanban-card][data-dragging=keyboard] {
  box-shadow: 0 0 0 1.5px var(--kanban-accent), 0 14px 30px -10px rgb(0 0 0/.75) !important;
}

/* Room-making: the cards after the aimed slot step down by the dragged cards' height, and the
   slot shows where the card will land. Transitions run only while a drag is live, so the commit
   lands without a second jump. */
[data-slot=kanban] { --kanban-drop-room: calc(var(--kanban-drop-size,4.5rem) + var(--kanban-card-gap)); }
[data-slot=kanban][data-card-drag] [data-slot=kanban-card] {
  transition: transform calc(220ms*var(--kf-speed,1)) var(--ease-house), box-shadow calc(140ms*var(--kf-speed,1)) var(--ease-house), background-color calc(140ms*var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-card][data-drop-after] { transform: translateY(var(--kanban-drop-room)); }
[data-slot=kanban][data-card-drag] [data-slot=kanban-list] {
  transition: padding-block-end calc(220ms*var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-list][data-drop-open]:not([data-windowed]) { padding-block-end: var(--kanban-drop-room); }
[data-slot=kanban-card][data-drop-before]::before, [data-slot=kanban-list][data-drop-end]::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  block-size: var(--kanban-drop-size,4.5rem);
  border-radius: var(--kanban-card-radius,.625rem);
  background: var(--kanban-slot);
  box-shadow: inset 0 0 0 1px color-mix(in oklab,var(--kanban-accent) 34%,transparent);
  pointer-events: none;
  animation: kf-kanban-slot calc(200ms*var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot=kanban-card][data-drop-before]::before { inset-block-end: calc(100% + var(--kanban-card-gap)); }
[data-slot=kanban-list][data-drop-end]::after { inset-block-end: 0; }
@keyframes kf-kanban-slot { from { opacity: 0; } }

/* Windowed lists keep their rows absolutely placed. */
[data-slot=kanban-list][data-windowed] { block-size: var(--kanban-list-size); display: block; }
[data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] {
  position: absolute;
  inset-inline: 0;
  inset-block-start: var(--kanban-card-offset);
  contain: layout paint style;
}
[data-slot=kanban-drop-indicator][data-drop-end]::before { content: none; }

/* Compact density: single-line rows in lanes. */
[data-slot=kanban][data-density=compact] { --kanban-card-gap: 0px; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-list] { gap: 0; }

/* The card in the hand: its own face, lifted onto a sheet shadow. A little tilt only in the
   springy and playful motion styles. */
[data-drag-preview][data-kanban-preview=card] {
  color: var(--kanban-card-ink,var(--card-foreground));
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
  box-shadow: 0 0 0 1px rgb(0 0 0/.07), 0 2px 6px -2px rgb(0 0 0/.1), 0 18px 36px -12px rgb(0 0 0/.3);
  scale: 1.02;
  rotate: var(--kanban-tilt,0deg);
  cursor: grabbing;
  animation: kf-kanban-lift calc(180ms*var(--kf-speed,1)) var(--ease-spring) both;
}
.dark [data-drag-preview][data-kanban-preview=card] {
  box-shadow: 0 0 0 1px rgb(255 255 255/.1), inset 0 1px 0 rgb(255 255 255/.08), 0 18px 36px -12px rgb(0 0 0/.8);
}
[data-drag-preview][data-kanban-preview=card] [data-kanban-chrome] { opacity: 1; }
@keyframes kf-kanban-lift { from { scale: 1; rotate: 0deg; } }
[data-drag-preview][data-kanban-preview-stack]::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: inherit;
  box-shadow: 0 0 0 1px rgb(0 0 0/.07), 0 8px 18px -10px rgb(0 0 0/.25);
  translate: 5px 6px;
  rotate: 1.5deg;
}
[data-kanban-preview-count] {
  position: absolute;
  inset-block-start: -.5rem;
  inset-inline-end: -.5rem;
  min-inline-size: 1.375rem;
  block-size: 1.375rem;
  padding-inline: .375rem;
  display: grid;
  place-items: center;
  border-radius: 99px;
  background: var(--primary);
  color: var(--primary-foreground);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 1px 2px rgb(0 0 0/.25);
}
[data-drag-preview][data-kanban-preview=column] {
  padding: .5rem .75rem;
  font-size: 13px;
  font-weight: 600;
  border-radius: .625rem;
  background: var(--popover);
  color: var(--popover-foreground);
  box-shadow: 0 0 0 1px rgb(0 0 0/.06), 0 12px 32px -8px rgb(0 0 0/.18);
}
@media (prefers-reduced-motion: reduce) {
  [data-drag-preview][data-kanban-preview] { animation: none; rotate: none; scale: none; }
  [data-slot=kanban-card][data-dragging=keyboard] { scale: none; }
}

@container kf-kanban (width <= 580px) {
  [data-slot=kanban-viewport] { --kanban-single-column: 1; }
  [data-slot=kanban-column-picker] { display: flex; }
  [data-slot=kanban-column]:not([data-mobile-active]) { display: none; }
  [data-slot=kanban-column][data-mobile-active] { flex-basis: 100%; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-header] { flex-direction: row; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-title] { writing-mode: horizontal-tb; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-actions] { margin-inline-start: auto; flex-direction: row; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-kanban-header-extra] { display: revert; }
}
`

const button = "inline-flex size-7 shrink-0 items-center justify-center gap-1.5 rounded-[7px] text-muted-foreground hover:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45 motion-reduce:transition-none transition-colors duration-[calc(120ms*var(--kf-speed,1))] ease-house"
const handle = cn(button, "touch-none cursor-grab select-none active:cursor-grabbing aria-disabled:cursor-default aria-disabled:opacity-45")
const key = "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]"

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
export const KanbanColumn = styledKanbanPart("column", "section", "relative flex min-w-0 flex-col rounded-[var(--kanban-radius,.875rem)] p-1.5")
export const KanbanColumnHeader = styledKanbanPart("column-header", "header", "flex min-h-9 min-w-0 items-center gap-1.5 rounded-[9px] ps-2 pe-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2")
export const KanbanColumnTitle = styledKanbanPart("column-title", "h3", "min-w-0 truncate text-[13px] leading-[1.3] font-semibold tracking-tight", state => state.text)
export const KanbanColumnCount = styledKanbanPart("column-count", "span", "shrink-0 text-xs leading-[1.3] tabular-nums", kanbanCountText)
export const KanbanColumnReason = styledKanbanPart("column-reason", "div", undefined, kanbanReasonText)
export const KanbanColumnHandle = styledKanbanPart("column-handle", "button", cn(handle, "-ms-1 w-5"))
export const KanbanCollapseTrigger = styledKanbanPart("collapse-trigger", "button", button)
export const KanbanColumnBody = styledKanbanPart("column-body", "div", "min-h-20 max-h-[24rem] overflow-y-auto overscroll-y-contain px-px pt-1 pb-1 [scrollbar-width:thin]")
export const KanbanList = styledKanbanPart("list", "ul", "relative m-0 flex list-none flex-col gap-[var(--kanban-card-gap,.5rem)] p-0")
export const KanbanCard = styledKanbanPart("card", "li", cn("relative flex min-w-0 select-none flex-col gap-2 rounded-[var(--kanban-card-radius,.625rem)] text-[color:var(--kanban-card-ink,var(--card-foreground))]", key))
export const KanbanCardHandle = styledKanbanPart("card-handle", "button", cn(handle, "size-6 rounded-[6px]"))
export const KanbanCardTitle = styledKanbanPart("card-title", "span", "line-clamp-2 min-w-0 text-[13.5px] leading-[1.38] font-medium tracking-[-0.005em] wrap-anywhere", state => state.text)
export const KanbanCardCover = styledKanbanPart("card-cover", "div", "overflow-hidden rounded-[7px]")
export const KanbanCardMeta = styledKanbanPart("card-meta", "div", "min-w-0 text-xs text-muted-foreground")
export const KanbanCardSelect = styledKanbanPart("card-select", "button", cn(button, "size-6 rounded-[6px] aria-pressed:text-[color:var(--kanban-drop-accent,var(--ring))]"))
export const KanbanActions = styledKanbanPart("actions", "div")
export const KanbanEmpty = styledKanbanPart("empty", "div", "flex min-h-16 items-center justify-center gap-2 px-3 text-center text-xs text-muted-foreground")
export const KanbanAddTrigger = styledKanbanPart("add-trigger", "button", cn(button, "w-auto px-2"))
export const KanbanEditor = styledKanbanPart("editor", "form", "flex min-w-0 flex-col gap-2")
export const KanbanBulkActions = styledKanbanPart("bulk-actions", "div", "pointer-events-none sticky bottom-3 z-20 flex justify-center")
export const KanbanColumnPicker = styledKanbanPart("column-picker", "div", "hidden min-w-0 items-center gap-2")
export const KanbanDropIndicator = styledKanbanPart("drop-indicator", "div", "pointer-events-none absolute inset-0")
export const KanbanStatus = styledKanbanPart("status", "div", "text-xs text-muted-foreground empty:hidden data-[save-state=rejected]:text-destructive", state => state.text)

export type KanbanProps = React.ComponentProps<typeof Kanban>
