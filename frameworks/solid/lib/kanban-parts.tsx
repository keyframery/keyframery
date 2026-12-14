import { omit, merge, createContext, useContext, createSignal, onCleanup, createMemo } from "solid-js"
import { type JSX } from "@solidjs/web"

import type { PropsOf, SlotName, StateOf } from "@ui-sdk/core"
import { type PartProps, type PrimitiveHandle, usePart, usePrimitive } from "@ui-sdk/solid/primitive"

import { kanban, type KanbanOptions, type KanbanState } from "../../../src/components/core/kanban"
import { Roll } from "../badge"
import { cn, withClass } from "./utils"

export type * from "../../../src/components/core/kanban"
export { capacityReason, kanbanProjection, visibleKanbanCards } from "../../../src/components/core/kanban"

const KanbanContext = createContext<PrimitiveHandle<typeof kanban> | null>(null)

function useKanbanHandle() {
  const handle = useContext(KanbanContext)
  if (!handle) throw new Error("Use Kanban parts inside a Kanban.")
  return handle
}

export function useKanban() {
  return useKanbanHandle().api
}

/** An accessor for the current selection. The core owns the board and its drag lifecycle. */
export function useKanbanState<T = KanbanState>(
  select: (state: KanbanState) => T = state => state as unknown as T,
  equals: (a: T, b: T) => boolean = Object.is,
) {
  const { instance } = useKanbanHandle()
  const read = () => select(instance.get())
  const [value, setValue] = createSignal(read, { equals })
  onCleanup(instance.subscribe(() => setValue(read)))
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

export function Kanban(input: KanbanRootProps) {
  const props = omit(input, "value", "defaultValue", "onValueChange", "selected", "defaultSelected", "onSelectedChange", "collapsed", "defaultCollapsed", "onCollapsedChange", "label", "instructions", "disabled", "readOnly", "allowCardDrag", "allowColumnDrag", "selectable", "wipMode", "density", "windowing", "visibleCardIds", "saveState", "revision", "canApply", "getId", "onBlocked")
  const handle = usePrimitive(kanban, () => ({
    value: input.value, defaultValue: input.defaultValue, onValueChange: input.onValueChange, selected: input.selected, defaultSelected: input.defaultSelected, onSelectedChange: input.onSelectedChange,
    collapsed: input.collapsed, defaultCollapsed: input.defaultCollapsed, onCollapsedChange: input.onCollapsedChange, label: input.label, instructions: input.instructions, disabled: input.disabled, readOnly: input.readOnly,
    allowCardDrag: input.allowCardDrag, allowColumnDrag: input.allowColumnDrag, selectable: input.selectable, wipMode: input.wipMode, density: input.density, windowing: input.windowing, visibleCardIds: input.visibleCardIds,
    saveState: input.saveState, revision: input.revision, canApply: input.canApply, getId: input.getId, onBlocked: input.onBlocked,
  }))
  const elementProps = omit(props, "children")
  const root = () => usePart(handle, "root", () => ({}), merge(elementProps, {
    children: (state: StateOf<typeof kanban, "root">) => (
      <>
        <KanbanInstructions class="sr-only" />
        {typeof props.children === "function" ? props.children(state) : props.children}
      </>
    ),
  }), "section")
  return (
    <KanbanContext value={handle}>
      <style>{motion}</style>
      {root()}
    </KanbanContext>
  )
}

type Tag = keyof JSX.IntrinsicElements
type Slot = Exclude<SlotName<typeof kanban>, "root">
type Part<S extends Slot, T extends Tag> = PartProps<T, StateOf<typeof kanban, S>> & PropsOf<typeof kanban, S>

export function styledKanbanPart<S extends Slot, T extends Tag>(
  slot: S, tag: T, base?: string, fallback?: (state: StateOf<typeof kanban, S>) => JSX.Element,
) {
  return function KanbanPart(input: Part<S, T>) {
    const props = omit(input, "class", "children")
    const handle = useKanbanHandle()
    const { value, kind } = props as { value?: string; kind?: "card" | "column" }
    const elementProps = omit(props, key => key === "value" || key === "kind")
    const keys = { ...(value === undefined ? {} : { value }), ...(kind === undefined ? {} : { kind }) }
    const merged = withClass(base, input.class)
    return usePart(handle, slot, () => (keys as PropsOf<typeof kanban, S>), merge(elementProps, {
      class: merged, get children() { return input.children ?? fallback },
    }) as PartProps<T, StateOf<typeof kanban, S>>, tag)
  }
}

export const KanbanViewport = styledKanbanPart("viewport", "div")
export const KanbanColumn = styledKanbanPart("column", "section")
export const KanbanColumnHeader = styledKanbanPart("column-header", "header")
export const KanbanColumnTitle = styledKanbanPart("column-title", "h3", undefined, state => state.text)
/* The count rolls to each projected number as a drag aims at the column. */
export const kanbanCountText = (state: StateOf<typeof kanban, "column-count">) => (
  <><span class="sr-only">{state.text}</span><Roll text={state.text} class="[mask-image:none]" /></>
)
/* The reason keeps its last words while it closes, so the chip shrinks with text in it. */
function HeldReason(input: { text: string }) {
  let held = ""
  const text = createMemo(() => held = input.text || held)
  return <span><span>{text()}</span></span>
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
