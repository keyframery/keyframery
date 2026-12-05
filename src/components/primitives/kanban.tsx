"use client"

import type { PropsOf, SlotName, StateOf } from "@ui-sdk/core"
import { type PartProps, type PrimitiveHandle, usePart, usePrimitive } from "@ui-sdk/react/primitive"
import * as React from "react"

import { kanban, type KanbanOptions } from "@/components/core/kanban"
import { Roll } from "@/components/primitives/badge"
import { cn } from "@/lib/utils"

export type * from "@/components/core/kanban"
export { kanbanProjection, visibleKanbanCards } from "@/components/core/kanban"

const KanbanContext = React.createContext<PrimitiveHandle<typeof kanban> | null>(null)

function useKanbanHandle() {
  const handle = React.useContext(KanbanContext)
  if (!handle) throw new Error("Use Kanban parts inside a Kanban.")
  return handle
}

export function useKanban() {
  return useKanbanHandle().api
}

export function useKanbanState() {
  const { instance } = useKanbanHandle()
  return React.useSyncExternalStore(instance.subscribe, instance.get, instance.get)
}

export type KanbanRootProps = KanbanOptions & Omit<PartProps<"section", StateOf<typeof kanban, "root">>, keyof KanbanOptions>

const motion = `
[data-slot=kanban-column] {
  transition: flex-basis calc(240ms * var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-column][data-collapsed] {
  transition-duration: calc(180ms * var(--kf-speed,1));
}
[data-slot=kanban-card], [data-slot=kanban-column-count] {
  transition: opacity calc(140ms * var(--kf-speed,1)) var(--ease-house),
    background-color calc(140ms * var(--kf-speed,1)) var(--ease-house),
    color calc(140ms * var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-editor] {
  animation: kf-kanban-editor calc(320ms * var(--kf-speed,1)) var(--ease-house) both;
}
@keyframes kf-kanban-editor {
  from { opacity: 0; translate: 0 -4px; }
}
[data-drag-preview][data-kanban-preview][data-kanban-settling] {
  scale: 1;
  rotate: 0deg;
  transition: translate calc((200ms + 60ms * var(--kf-flourish,0)) * var(--kf-speed,1)) var(--kanban-settle-ease,var(--ease-house)),
    scale calc(200ms * var(--kf-speed,1)) var(--ease-house), rotate calc(200ms * var(--kf-speed,1)) var(--ease-house),
    box-shadow calc(200ms * var(--kf-speed,1)) var(--ease-house);
}
[data-drag-preview][data-kanban-preview][data-kanban-settling=fade] {
  opacity: 0;
  transition: opacity calc(140ms * var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-card][data-kanban-landing] { opacity: 0 !important; transition: none !important; }
@media (prefers-reduced-motion: reduce) {
  [data-slot^=kanban], [data-drag-preview][data-kanban-preview] {
    transition: none !important;
    animation: none !important;
  }
}
`

type Instance = PrimitiveHandle<typeof kanban>["instance"]

/* Committed moves glide: the cards' boxes are read before the board changes and again after it
   paints, and every card that moved plays from its old place to its new one (FLIP). A rollback
   from the application plays the same way, so a rejected move visibly returns. The card a pointer
   dropped is skipped: its copy is already flying into place. New cards rise in. */
function useCardFlip(instance: Instance) {
  const before = React.useRef<Map<string, DOMRect> | null>(null)
  const known = React.useRef<Set<string> | null>(null)
  const dropped = React.useRef<Set<string>>(new Set())
  React.useEffect(() => {
    let previous = instance.get()
    return instance.subscribe(() => {
      const state = instance.get()
      const last = previous
      previous = state
      if (last.drag?.pointer && !state.drag) dropped.current = new Set(last.drag.ids)
      if (!last.drag && state.drag) dropped.current = new Set()
      if (state.value.cardOrder === last.value.cardOrder) return
      const root = globalThis.document?.getElementById(instance.id)
      if (!root || root.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) return
      const boxes = new Map<string, DOMRect>()
      for (const card of root.querySelectorAll<HTMLElement>("[data-slot=kanban-card][data-card-id]")) {
        boxes.set(card.dataset.cardId!, card.getBoundingClientRect())
      }
      before.current = boxes
      known.current = new Set(Object.keys(last.value.cards))
    })
  }, [instance])
  React.useLayoutEffect(() => {
    const boxes = before.current
    if (!boxes) return
    const state = instance.get()
    const root = globalThis.document?.getElementById(instance.id)
    if (!root) return
    const cards = root.querySelectorAll<HTMLElement>("[data-slot=kanban-card][data-card-id]")
    // Wait for the commit that shows the new order.
    const changed = [...cards].some((card) => {
      const box = boxes.get(card.dataset.cardId!)
      if (!box) return true
      const now = card.getBoundingClientRect()
      return Math.abs(now.top - box.top) > 0.5 || Math.abs(now.left - box.left) > 0.5
    }) || cards.length !== boxes.size
    if (!changed) return
    before.current = null
    const styles = getComputedStyle(root)
    const speed = Number.parseFloat(styles.getPropertyValue("--kf-speed")) || 1
    const flourish = Number.parseFloat(styles.getPropertyValue("--kf-flourish")) || 0
    const easing = styles.getPropertyValue(flourish > 0 ? "--ease-spring" : "--ease-house").trim() || "ease-out"
    const skip = dropped.current
    dropped.current = new Set()
    const existed = known.current
    for (const card of cards) {
      const id = card.dataset.cardId!
      if (skip.has(id) || typeof card.animate !== "function") continue
      const box = boxes.get(id)
      if (!box) {
        if (existed && !existed.has(id) && state.value.cards[id]) {
          card.animate([{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }], { duration: 320 * speed, easing })
        }
        continue
      }
      const now = card.getBoundingClientRect()
      const dx = box.left - now.left
      const dy = box.top - now.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      card.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: (240 + 60 * flourish) * speed, easing })
    }
  })
}

export function Kanban({
  value, defaultValue, onValueChange, selected, defaultSelected, onSelectedChange,
  collapsed, defaultCollapsed, onCollapsedChange, label, instructions, disabled, readOnly,
  allowCardDrag, allowColumnDrag, selectable, wipMode, density, windowing, visibleCardIds,
  saveState, revision, canApply, getId, onBlocked, ...props
}: KanbanRootProps) {
  const handle = usePrimitive(kanban, {
    value, defaultValue, onValueChange, selected, defaultSelected, onSelectedChange,
    collapsed, defaultCollapsed, onCollapsedChange, label, instructions, disabled, readOnly,
    allowCardDrag, allowColumnDrag, selectable, wipMode, density, windowing, visibleCardIds,
    saveState, revision, canApply, getId, onBlocked,
  })
  useCardFlip(handle.instance)
  const { children, ...elementProps } = props
  const root = usePart(handle, "root", {}, {
    ...elementProps,
    children: (state) => (
      <>
        <KanbanInstructions className="sr-only" />
        {typeof children === "function" ? children(state) : children}
      </>
    ),
  }, "section")
  return (
    <KanbanContext.Provider value={handle}>
      <style href="kf-kanban-motion" precedence="default">{motion}</style>
      {root}
    </KanbanContext.Provider>
  )
}

type Tag = keyof React.JSX.IntrinsicElements
type Slot = Exclude<SlotName<typeof kanban>, "root">
type Part<S extends Slot, T extends Tag> = PartProps<T, StateOf<typeof kanban, S>> & PropsOf<typeof kanban, S>

export function styledKanbanPart<S extends Slot, T extends Tag>(
  slot: S, tag: T, base?: string, fallback?: (state: StateOf<typeof kanban, S>) => React.ReactNode,
) {
  return function KanbanPart({ className, children = fallback, ...props }: Part<S, T>) {
    const handle = useKanbanHandle()
    const { value, kind, ...elementProps } = props as typeof props & { value?: string; kind?: "card" | "column" }
    const keys = { ...(value === undefined ? {} : { value }), ...(kind === undefined ? {} : { kind }) }
    const merged = typeof className === "function" ? (state: StateOf<typeof kanban, S>) => cn(base, className(state)) : cn(base, className)
    return usePart(handle, slot, keys as PropsOf<typeof kanban, S>, {
      ...elementProps, className: merged, children,
    } as Parameters<typeof usePart<typeof kanban, S, T>>[3], tag)
  }
}

export const KanbanViewport = styledKanbanPart("viewport", "div")
export const KanbanColumn = styledKanbanPart("column", "section")
export const KanbanColumnHeader = styledKanbanPart("column-header", "header")
export const KanbanColumnTitle = styledKanbanPart("column-title", "h3", undefined, state => state.text)
/* The count rolls to each projected number as a drag aims at the column. */
export const kanbanCountText = (state: StateOf<typeof kanban, "column-count">) => <Roll text={state.text} />
/* The reason keeps its last words while it closes, so the chip shrinks with text in it. */
function HeldReason({ text }: { text: string }) {
  const last = React.useRef(text)
  if (text) last.current = text
  return <span><span>{last.current}</span></span>
}
export const kanbanReasonText = (state: StateOf<typeof kanban, "column-reason">) => <HeldReason text={state.text} />
export const KanbanColumnCount = styledKanbanPart("column-count", "span", undefined, kanbanCountText)
export const KanbanColumnReason = styledKanbanPart("column-reason", "div", undefined, kanbanReasonText)
export const KanbanColumnHandle = styledKanbanPart("column-handle", "button")
export const KanbanCollapseTrigger = styledKanbanPart("collapse-trigger", "button")
export const KanbanColumnBody = styledKanbanPart("column-body", "div")
export const KanbanList = styledKanbanPart("list", "ul")
export const KanbanCard = styledKanbanPart("card", "li")
export const KanbanCardHandle = styledKanbanPart("card-handle", "button")
export const KanbanCardTitle = styledKanbanPart("card-title", "span", undefined, state => state.text)
export const KanbanCardCover = styledKanbanPart("card-cover", "div")
export const KanbanCardMeta = styledKanbanPart("card-meta", "div")
export const KanbanCardSelect = styledKanbanPart("card-select", "button")
export const KanbanActions = styledKanbanPart("actions", "div")
export const KanbanEmpty = styledKanbanPart("empty", "div")
export const KanbanAddTrigger = styledKanbanPart("add-trigger", "button")
export const KanbanEditor = styledKanbanPart("editor", "form")
export const KanbanBulkActions = styledKanbanPart("bulk-actions", "div")
export const KanbanColumnPicker = styledKanbanPart("column-picker", "div")
export const KanbanDropIndicator = styledKanbanPart("drop-indicator", "div")
export const KanbanStatus = styledKanbanPart("status", "div", undefined, state => state.text)
export const KanbanInstructions = styledKanbanPart("instructions", "p", undefined, state => state.text)
