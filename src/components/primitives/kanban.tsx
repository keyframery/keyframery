"use client"

import type { PropsOf, SlotName, StateOf } from "@ui-sdk/core"
import { type PartProps, type PrimitiveHandle, usePart, usePrimitive } from "@ui-sdk/react/primitive"
import * as React from "react"

import { kanban, type KanbanOptions, type KanbanState } from "@/components/core/kanban"
import { Roll } from "@/components/primitives/badge"
import { cn } from "@/lib/utils"

export type * from "@/components/core/kanban"
export { capacityReason, kanbanProjection, visibleKanbanCards } from "@/components/core/kanban"

const KanbanContext = React.createContext<PrimitiveHandle<typeof kanban> | null>(null)

function useKanbanHandle() {
  const handle = React.useContext(KanbanContext)
  if (!handle) throw new Error("Use Kanban parts inside a Kanban.")
  return handle
}

export function useKanban() {
  return useKanbanHandle().api
}

const wholeState = (state: KanbanState) => state

export function useKanbanState(): KanbanState
export function useKanbanState<T>(select: (state: KanbanState) => T, equal?: (a: T, b: T) => boolean): T
export function useKanbanState<T>(
  select: (state: KanbanState) => T | KanbanState = wholeState,
  equal: (a: T, b: T) => boolean = Object.is,
) {
  const { instance } = useKanbanHandle()
  const committed = React.useRef<{ value: T } | null>(null)
  const snapshot = React.useMemo(() => {
    let state: KanbanState | undefined
    let selection: T
    return () => {
      const next = instance.get()
      if (state === next) return selection
      const value = select(next) as T
      const previous = state ? { value: selection } : committed.current
      if (!previous || !equal(previous.value, value)) selection = value
      else selection = previous.value
      state = next
      return selection
    }
  }, [instance, select, equal])
  const value = React.useSyncExternalStore(instance.subscribe, snapshot, snapshot)
  React.useEffect(() => { committed.current = { value } }, [value])
  return value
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
  animation: none;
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
[data-slot=kanban-card][data-kanban-flip=from] {
  translate: var(--kanban-flip-x) var(--kanban-flip-y);
  transition: none !important;
}
[data-slot=kanban-card][data-kanban-flip=to] {
  translate: 0 0;
  transition: translate calc(240ms * var(--kf-speed,1)) var(--ease-house) !important;
}
[data-slot=kanban-card]:is([data-kanban-flip=enter],[data-kanban-flip=grow]) {
  animation: kf-kanban-enter calc(320ms * var(--kf-speed,1)) var(--ease-house) both;
}
@keyframes kf-kanban-enter { from { opacity: 0; translate: 0 6px; } }
@supports (interpolate-size: allow-keywords) {
  [data-slot=kanban][data-density=comfortable] [data-slot=kanban-card][data-kanban-flip=grow] {
    interpolate-size: allow-keywords;
    block-size: auto;
    min-block-size: 0;
    overflow: clip;
    animation-name: kf-kanban-grow;
  }
}
@keyframes kf-kanban-grow {
  from { block-size: 0; padding-block: 0; opacity: 0; translate: 0 6px; }
}
[data-drag-preview][data-kanban-exit] {
  animation: kf-kanban-exit calc(180ms * var(--kf-speed,1)) var(--ease-house) both;
}
@keyframes kf-kanban-exit { to { opacity: 0; scale: .98; } }
@media (prefers-reduced-motion: reduce) {
  [data-slot^=kanban], [data-drag-preview][data-kanban-preview] {
    transition: none !important;
    animation: none !important;
  }
}
`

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
export const kanbanCountText = (state: StateOf<typeof kanban, "column-count">) => (
  <><span className="sr-only">{state.text}</span><Roll text={state.text} className="[mask-image:none]" /></>
)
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
