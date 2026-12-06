import {
  announce, bindDrag, bindDragPreview, createChange, createFocusRecovery, createReorder, createSelection,
  createVirtualizer, css, definePrimitive, idPart, isRTL, keepFocus, settleDraft,
  type ChangeDetails, type ChangeSource, type ReorderDraft, type VirtualItem,
} from "@ui-sdk/core"

export type KanbanCardData = { id: string; title: string }
export type KanbanColumnData = { id: string; title: string; wipLimit?: number }
export type KanbanValue = {
  columnOrder: string[]
  columns: Record<string, KanbanColumnData>
  cards: Record<string, KanbanCardData>
  cardOrder: Record<string, string[]>
}
export type Move = {
  cardIds: string[]
  from: Array<{ cardId: string; columnId: string; index: number }>
  to: { columnId: string; index: number }
}
export type SaveState =
  | { status: "idle" }
  | { status: "saving" | "saved"; operationId: string }
  | { status: "rejected"; operationId: string; message: string }
export type BoardCommand =
  | { type: "move-cards"; move: Move }
  | { type: "move-column"; columnId: string; from: number; to: number }
  | { type: "add-card" | "rename-card"; cardId: string; columnId: string; title: string }
  | { type: "remove-card"; cardId: string; columnId: string }
  | { type: "add-column" | "rename-column"; columnId: string; title: string }
  | { type: "remove-column"; columnId: string }
  | { type: "set-column-limit"; columnId: string; limit?: number }
export type ValueReason =
  | "drag" | "move-key" | "move-menu" | "imperative"
  | "add-card" | "rename-card" | "remove-card" | "add-column" | "rename-column" | "remove-column" | "set-column-limit"
export type KanbanChangeDetails = ChangeDetails<ValueReason> & {
  operationId: string
  command: BoardCommand
}
export type KanbanOptions = {
  value?: KanbanValue
  defaultValue?: KanbanValue
  onValueChange?: (value: KanbanValue, details: KanbanChangeDetails) => void
  selected?: string[]
  defaultSelected?: string[]
  onSelectedChange?: (ids: string[], details: ChangeDetails<"item-press" | "range" | "clear">) => void
  collapsed?: string[]
  defaultCollapsed?: string[]
  onCollapsedChange?: (ids: string[], details: ChangeDetails<"disclosure" | "imperative">) => void
  label?: string
  instructions?: string
  disabled?: boolean
  readOnly?: boolean
  allowCardDrag?: boolean
  allowColumnDrag?: boolean
  selectable?: boolean
  wipMode?: "hard" | "warn"
  density?: "comfortable" | "compact"
  windowing?: false | { estimatedCardHeight: number; overscan: number }
  visibleCardIds?: string[]
  saveState?: SaveState
  revision?: string | number
  canApply?: (command: BoardCommand, value: KanbanValue) => true | string
  getId?: (kind: "card" | "column") => string
  onBlocked?: (reason: string, command: BoardCommand) => void
}

const emptyValue: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
const idle: SaveState = { status: "idle" }
const emptyIds: string[] = []
const instructions = "Use the arrow keys to browse. Press Space or Enter to pick up and drop, Escape to cancel, or F2 to edit. Use the actions to move without dragging."
const sameOrder = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i])
const validId = (id: unknown): id is string => typeof id === "string" && id.length > 0
const has = (record: object, id: string) => Object.hasOwn(record, id)
const cleanTitle = (title: unknown) => typeof title === "string" ? title.trim() : ""

export function normalizeKanbanValue(value: KanbanValue): KanbanValue {
  const columns: KanbanValue["columns"] = Object.create(null)
  const cards: KanbanValue["cards"] = Object.create(null)
  const cardOrder: KanbanValue["cardOrder"] = Object.create(null)
  const columnOrder: string[] = []
  for (const id of value.columnOrder) {
    if (!validId(id) || has(columns, id) || !has(value.columns, id)) continue
    const column = value.columns[id]
    if (column?.id !== id || typeof column.title !== "string") continue
    columns[id] = column
    columnOrder.push(id)
  }
  for (const column of columnOrder) {
    cardOrder[column] = []
    for (const id of (has(value.cardOrder, column) ? value.cardOrder[column] : []) ?? []) {
      if (!validId(id) || has(columns, id) || has(cards, id) || !has(value.cards, id)) continue
      const card = value.cards[id]
      if (card?.id !== id || typeof card.title !== "string") continue
      cards[id] = card
      cardOrder[column].push(id)
    }
  }
  const exact = sameOrder(value.columnOrder, columnOrder) &&
    columnOrder.every(id => {
      const original = value.cardOrder[id]
      return original !== undefined && sameOrder(original, cardOrder[id] ?? emptyIds)
    }) &&
    Object.keys(value.columns).length === columnOrder.length &&
    Object.keys(value.cardOrder).length === columnOrder.length &&
    Object.keys(value.cards).length === Object.keys(cards).length
  return exact ? value : { columns, cards, cardOrder, columnOrder }
}

export function cardLocations(value: KanbanValue) {
  const locations = new Map<string, Move["from"][number]>()
  for (const columnId of value.columnOrder) {
    (value.cardOrder[columnId] ?? emptyIds).forEach((cardId, index) => locations.set(cardId, { cardId, columnId, index }))
  }
  return locations
}

export function proposeCardMove(
  value: KanbanValue, ids: string[], columnId: string, index?: number,
  locations = cardLocations(value),
): Move | string {
  if (!validId(columnId) || !has(value.columns, columnId)) return "Choose an existing destination column."
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
    !ids.every(id => validId(id) && locations.has(id))) return "Choose existing cards with distinct IDs."
  const from = ids.map(id => locations.get(id)!)
  const columns = new Map(value.columnOrder.map((id, position) => [id, position]))
  from.sort((a, b) => columns.get(a.columnId)! - columns.get(b.columnId)! || a.index - b.index)
  const count = (value.cardOrder[columnId]?.length ?? 0) - from.filter(item => item.columnId === columnId).length
  const position = index === undefined ? count : index
  if (!Number.isInteger(position) || position < 0 || position > count) return "Choose a position inside the destination column."
  return { cardIds: from.map(item => item.cardId), from, to: { columnId, index: position } }
}

export function capacityReason(value: KanbanValue, columnId: string, additions: number, mode: KanbanOptions["wipMode"]) {
  const column = value.columns[columnId]
  if (!column) return "Choose an existing destination column."
  const count = value.cardOrder[columnId]?.length ?? 0
  const limit = column.wipLimit
  if (mode === "warn" || additions <= 0 || limit === undefined || count + additions <= limit) return
  return `${column.title} is at capacity (${count} of ${limit}).`
}

export function applyBoardCommand(value: KanbanValue, command: BoardCommand): KanbanValue {
  switch (command.type) {
    case "move-cards": {
      const { move } = command
      const moved = new Set(move.cardIds)
      const order = { ...value.cardOrder }
      for (const id of new Set([...move.from.map(item => item.columnId), move.to.columnId])) {
        order[id] = (value.cardOrder[id] ?? emptyIds).filter(cardId => !moved.has(cardId))
      }
      const destination = order[move.to.columnId] ?? []
      destination.splice(move.to.index, 0, ...move.cardIds)
      order[move.to.columnId] = destination
      return Object.keys(order).every(id => order[id] === value.cardOrder[id] ||
        sameOrder(order[id] ?? emptyIds, value.cardOrder[id] ?? emptyIds))
        ? value : { ...value, cardOrder: order }
    }
    case "move-column": {
      if (command.from === command.to) return value
      const columnOrder = [...value.columnOrder]
      columnOrder.splice(command.from, 1)
      columnOrder.splice(command.to, 0, command.columnId)
      return { ...value, columnOrder }
    }
    case "add-column":
      return { ...value, columnOrder: [...value.columnOrder, command.columnId],
        columns: { ...value.columns, [command.columnId]: { id: command.columnId, title: command.title } },
        cardOrder: { ...value.cardOrder, [command.columnId]: [] } }
    case "rename-column": {
      const column = value.columns[command.columnId]
      return !column || column.title === command.title ? value : { ...value, columns: { ...value.columns, [command.columnId]: { ...column, title: command.title } } }
    }
    case "set-column-limit": {
      const column = value.columns[command.columnId]
      if (!column || column.wipLimit === command.limit) return value
      return { ...value, columns: { ...value.columns, [column.id]: { ...column, wipLimit: command.limit } } }
    }
    case "remove-column": {
      const { [command.columnId]: _column, ...columns } = value.columns
      const { [command.columnId]: _order, ...cardOrder } = value.cardOrder
      return { ...value, columns, cardOrder, columnOrder: value.columnOrder.filter(id => id !== command.columnId) }
    }
    case "add-card":
      return { ...value, cards: { ...value.cards, [command.cardId]: { id: command.cardId, title: command.title } },
        cardOrder: { ...value.cardOrder, [command.columnId]: [...(value.cardOrder[command.columnId] ?? emptyIds), command.cardId] } }
    case "rename-card":
      return value.cards[command.cardId]?.title === command.title ? value : {
        ...value, cards: { ...value.cards, [command.cardId]: { id: command.cardId, title: command.title } },
      }
    case "remove-card": {
      const { [command.cardId]: _card, ...cards } = value.cards
      return { ...value, cards, cardOrder: { ...value.cardOrder, [command.columnId]: (value.cardOrder[command.columnId] ?? emptyIds).filter(id => id !== command.cardId) } }
    }
  }
}

/** Counts rows whose midpoint is at or before a pointer in content coordinates. */
export function insertionAt(offset: number, ends: readonly number[]) {
  let low = 0
  let high = ends.length - 1
  while (low < high) {
    const middle = (low + high) >>> 1
    if (offset < (ends[middle]! + ends[middle + 1]!) / 2) high = middle
    else low = middle + 1
  }
  return low
}

type Editor = { kind: "card" | "column"; columnId?: string; cardId?: string; placement?: "top" | "bottom"; error?: string }
type Removal = { kind: "card" | "column"; id: string }
type Target = { columnId: string; index: number; blocked?: string; atCapacity?: true }
type Drag = { kind: "card" | "column"; id: string; ids: string[]; pointer: boolean; target: Target | null; size?: number; previewSize?: number }
type Window = { items: VirtualItem[]; size: number }
type ColumnScroller = {
  el: HTMLElement
  virtualizer?: ReturnType<typeof createVirtualizer>
  /** The space between windowed cards, read from the list's gap. Rows are a card plus this. */
  gap?: number
  /** Takes a card's new height into the windowed layout on the next frame. */
  resize?: (key: string, change: number) => void
  dispose?: () => void
}
type PickedPart = { value: string }

function settings(options: KanbanOptions) {
  return {
    label: options.label ?? "Kanban board",
    instructions: options.instructions ?? instructions,
    readOnly: options.readOnly ?? false,
    disabled: options.disabled ?? false,
    allowCardDrag: options.allowCardDrag ?? true,
    allowColumnDrag: options.allowColumnDrag ?? true,
    selectable: options.selectable ?? true,
    density: options.density ?? "comfortable",
    wipMode: options.wipMode ?? "hard",
    windowing: options.windowing ?? false,
    visibleCardIds: options.visibleCardIds,
    saveState: options.saveState ?? idle,
    revision: options.revision,
  }
}
export type KanbanState = ReturnType<typeof settings> & {
  value: KanbanValue
  selected: string[]
  collapsed: string[]
  activeColumn: string
  focus: Record<string, string>
  message: string
  drag: Drag | null
  columnDraft: ReorderDraft | null
  columnOrder: string[]
  editor: Editor | null
  removal: Removal | null
  rollbackColumn?: string
  windows: Record<string, Window>
}

const filteredCache = new WeakMap<string[], Set<string>>()
export function visibleKanbanCards(state: Pick<KanbanState, "value" | "visibleCardIds">, columnId: string) {
  const ids = state.value.cardOrder[columnId] ?? emptyIds
  if (!state.visibleCardIds) return ids
  let visible = filteredCache.get(state.visibleCardIds)
  if (!visible) {
    visible = new Set(state.visibleCardIds)
    filteredCache.set(state.visibleCardIds, visible)
  }
  return ids.filter(id => visible.has(id))
}

const valueCache = new WeakMap<KanbanValue, KanbanValue>()
function incoming(value: KanbanValue) {
  let normalized = valueCache.get(value)
  if (!normalized) {
    normalized = normalizeKanbanValue(value)
    if (normalized !== value && (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !== "production") console.warn("Kanban excluded invalid or duplicate board references.")
    valueCache.set(value, normalized)
  }
  return normalized
}

const positionCache = new WeakMap<KanbanValue, ReturnType<typeof cardLocations>>()
function positions(value: KanbanValue) {
  let index = positionCache.get(value)
  if (!index) {
    index = cardLocations(value)
    positionCache.set(value, index)
  }
  return index
}

const partValue = { value: "string" } as const
const clickKeys = ["Enter", " "] as const
function onButtonKey(event: KeyboardEvent, press: () => void) {
  if (event.defaultPrevented || !clickKeys.some(key => key === event.key)) return
  event.preventDefault()
  if (!event.repeat) press()
}
const moveKeys = ["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Escape", "Tab", "F2"] as const
const canEdit = (state: KanbanState) => !state.disabled && !state.readOnly && state.saveState.status !== "saving"
function safeView(ids: string[], records: object) {
  if (!Array.isArray(ids)) return emptyIds
  if (ids.every(id => has(records, id)) && new Set(ids).size === ids.length) return ids
  return [...new Set(ids.filter(id => has(records, id)))]
}
const countLabel = (count: number) => `${count} ${count === 1 ? "card" : "cards"}`
const fullCount = (state: KanbanState, id: string) => state.value.cardOrder[id]?.length ?? 0
const activeColumn = (state: KanbanState) => state.value.columnOrder.includes(state.activeColumn) ? state.activeColumn : state.value.columnOrder[0]
const focusedCard = (state: KanbanState, id: string) => {
  const visible = visibleKanbanCards(state, id)
  const previous = state.focus[id]
  return previous && visible.includes(previous) ? previous : visible[0]
}
const wip = (state: KanbanState, id: string) => {
  const limit = state.value.columns[id]?.wipLimit
  if (limit === undefined) return
  const count = fullCount(state, id)
  return count > limit ? "over" : count === limit ? "full" : undefined
}
/** The count a column will have if the card drag in progress drops where it is aimed now. */
export function kanbanProjection(state: Pick<KanbanState, "value" | "drag" | "wipMode">, columnId: string) {
  const count = state.value.cardOrder[columnId]?.length ?? 0
  const limit = state.value.columns[columnId]?.wipLimit
  const drag = state.drag
  let projected = count
  if (drag?.kind === "card" && drag.target) {
    const locations = positions(state.value)
    const leaving = drag.ids.filter(id => locations.get(id)?.columnId === columnId).length
    projected = drag.target.columnId === columnId ? count - leaving + drag.ids.length : count - leaving
  }
  const target = drag?.kind === "card" && drag.target?.columnId === columnId ? drag.target : undefined
  const over = limit !== undefined && projected > limit
  return {
    count, projected, limit, delta: projected - count, over,
    full: limit !== undefined && projected === limit,
    target: !!target, blocked: target?.blocked,
  }
}
/** The aimed slot in a column, when it differs from where the dragged card already is. */
const openSlot = (state: KanbanState, columnId: string) => {
  const drag = state.drag
  const target = drag?.kind === "card" ? drag.target : undefined
  if (!target || target.columnId !== columnId || target.blocked || state.collapsed.includes(columnId)) return undefined
  const location = positions(state.value).get(drag!.id)
  if (drag!.ids.length === 1 && location?.columnId === columnId && location.index === target.index) return undefined
  return target
}
const internalShift = (state: KanbanState, columnId: string) => {
  const drag = state.drag
  if (drag?.kind !== "card" || drag.ids.length !== 1 || drag.target?.columnId !== columnId) return
  const source = positions(state.value).get(drag.id)
  return source?.columnId === columnId ? source : undefined
}
const projectionText = (state: KanbanState, columnId: string) => {
  if (!state.drag && state.saveState.status === "rejected" && state.rollbackColumn === columnId) return "Move reverted"
  const { limit, over, blocked, target } = kanbanProjection(state, columnId)
  if (blocked && !(target && state.drag?.target?.atCapacity)) return blocked
  return over ? `Over limit · allows ${limit}` : ""
}
const cardName = (state: KanbanState, id: string) => state.value.cards[id]?.title ?? id
const columnName = (state: KanbanState, id: string) => state.value.columns[id]?.title ?? id

const agentItems = new WeakMap<KanbanValue, { value: string; label: string }[]>()
export function kanbanItems(value: KanbanValue) {
  let items = agentItems.get(value)
  if (!items) {
    items = value.columnOrder.flatMap(id => {
      const column = value.columns[id]?.title ?? id
      const order = value.cardOrder[id] ?? emptyIds
      return [{ value: id, label: `${column} · ${countLabel(order.length)}` }, ...order.map(card => ({
        value: card, label: `${card} ${value.cards[card]?.title ?? ""} · ${column}`,
      }))]
    })
    agentItems.set(value, items)
  }
  return items
}

/** Controls inside a card that keep their own press: the grip starts its own drag. */
const noCardDrag = [
  "input", "textarea", "select", "a[href]", "button:not([data-kanban-detail])", "[role=button]:not([data-kanban-detail])", "[contenteditable=true]", "[role=menu]", "[role=menuitem]",
  "[data-slot=kanban-card-handle]", "[data-slot=kanban-card-select]", "[data-slot=kanban-actions]",
  "[data-slot=kanban-editor]", "[data-kanban-no-drag]",
].join(",")

export const kanban = definePrimitive({
  name: "kanban",
  options: {
    value: "value", defaultValue: "value", onValueChange: "callback",
    selected: "value", defaultSelected: "value", onSelectedChange: "callback",
    collapsed: "value", defaultCollapsed: "value", onCollapsedChange: "callback",
    label: "string", instructions: "string", disabled: "boolean", readOnly: "boolean",
    allowCardDrag: "boolean", allowColumnDrag: "boolean", selectable: "boolean",
    wipMode: "value", density: "value", windowing: "value", visibleCardIds: "value",
    saveState: "value", revision: "value", canApply: "callback", getId: "callback", onBlocked: "callback",
  },
  controlled: ["value", "selected", "collapsed", "saveState"],
  state: (options: KanbanOptions): KanbanState => {
    const value = incoming(options.value ?? options.defaultValue ?? emptyValue)
    const state: KanbanState = {
      ...settings(options), value,
      selected: safeView(options.selected ?? options.defaultSelected ?? emptyIds, value.cards),
      collapsed: safeView(options.collapsed ?? options.defaultCollapsed ?? emptyIds, value.columns),
      activeColumn: value.columnOrder[0] ?? "", focus: {}, message: "", drag: null, columnDraft: null, columnOrder: value.columnOrder,
      editor: null, removal: null, windows: {},
    }
    if (state.windowing) {
      const estimate = Math.max(1, state.windowing.estimatedCardHeight || 76)
      const overscan = Math.max(0, state.windowing.overscan || 0)
      for (const column of value.columnOrder) {
        const ids = visibleKanbanCards(state, column)
        const limit = Math.min(ids.length, Math.ceil(384 / estimate) + overscan, 40)
        state.windows[column] = {
          size: ids.length * estimate,
          items: ids.slice(0, limit).map((key, index) => ({ index, key, start: index * estimate, size: estimate })),
        }
      }
    }
    return state
  },
  sync: (options) => ({
    ...settings(options),
    ...(options.value === undefined ? {} : { value: incoming(options.value), columnOrder: incoming(options.value).columnOrder }),
    ...(options.selected === undefined ? {} : { selected: options.selected }),
    ...(options.collapsed === undefined ? {} : { collapsed: options.collapsed }),
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    let sequence = 0
    let cleanupPointer: (() => void) | undefined
    let cleanupPreview: (() => void) | undefined
    /* Set by the board's motion binding: lifts a copy of a card picked up from the keyboard. */
    let liftCard: ((id: string) => void) | undefined
    /* Set by the board's motion binding: records where every card is painted just before a drop. */
    let captureDrop: ((id: string) => void) | undefined
    /** Shows a landed card at full strength in the same frame its flying copy goes away. */
    const reveal = (card: HTMLElement | null | undefined) => {
      if (!card) return
      card.style.transition = "none"
      card.removeAttribute("data-kanban-landing")
      card.removeAttribute("data-kanban-lifted")
      void card.offsetWidth
      card.ownerDocument.defaultView?.requestAnimationFrame(() => card.style.removeProperty("transition"))
    }
    const cleanCardCopy = (copy: HTMLElement) => {
      for (const name of ["data-dragging", "data-selected", "data-drop-before", "data-drop-after", "data-drop-shift", "data-drop-away", "data-kanban-lifted", "data-kanban-flip"]) copy.removeAttribute(name)
      copy.style.removeProperty("--kanban-card-offset")
    }
    const carryVariables = (copy: HTMLElement, root: HTMLElement) => {
      const styles = root.ownerDocument.defaultView!.getComputedStyle(root)
      for (const variable of [
        "--kanban-card-face", "--kanban-card-ink", "--kanban-radius", "--kanban-card-radius", "--kanban-card-padding",
        "--kanban-drop-accent", "--kanban-accent", "--kf-speed", "--kf-flourish", "--ease-house", "--ease-spring",
      ]) {
        const value = styles.getPropertyValue(variable)
        if (value) copy.style.setProperty(variable, value)
      }
    }
    /** Where the open slot in a column is painted, in viewport pixels. */
    const slotRect = (columnId: string) => {
      const list = context.element("list", columnId)
      const win = list?.ownerDocument.defaultView
      if (!list || !win) return
      const end = list.hasAttribute("data-drop-end")
      const anchor = end ? list : list.querySelector<HTMLElement>(":scope > [data-drop-before]")
      if (!anchor) return
      const slot = win.getComputedStyle(anchor, end ? "::after" : "::before")
      const zoom = anchor.currentCSSZoom || 1
      const height = Number.parseFloat(slot.height) * zoom
      const inset = Number.parseFloat(slot.bottom) * zoom
      if (!(height > 0) || !Number.isFinite(inset)) return
      const rect = anchor.getBoundingClientRect()
      const style = win.getComputedStyle(anchor)
      return {
        left: rect.left + Number.parseFloat(style.borderLeftWidth) * zoom,
        top: rect.bottom - Number.parseFloat(style.borderBottomWidth) * zoom - inset - height,
      }
    }
    let editorTrigger: HTMLElement | undefined
    let removalTrigger: HTMLElement | undefined
    let pendingMove: { operationId: string; id: string; focus?: Element } | undefined
    const scrollers = new Map<string, ColumnScroller>()
    const layouts = new Map<string, { ids: string[]; ends: number[] }>()
    const heights = new Map<string, Map<string, number>>()
    const pendingWindows = new Map<string, Window>()
    let cancelWindowFrame: (() => void) | undefined

    const flushWindows = () => {
      cancelWindowFrame?.()
      cancelWindowFrame = undefined
      if (!pendingWindows.size) return
      const windows = { ...store.get().windows, ...Object.fromEntries(pendingWindows) }
      pendingWindows.clear()
      store.set({ windows })
    }

    const publishWindow = (id: string, next: Window, el: HTMLElement) => {
      pendingWindows.set(id, next)
      if (cancelWindowFrame) return
      const win = el.ownerDocument.defaultView
      if (!win) {
        flushWindows()
        return
      }
      const frame = win.requestAnimationFrame(flushWindows)
      cancelWindowFrame = () => win.cancelAnimationFrame(frame)
    }

    const say = (message: string, patch?: Pick<KanbanState, "drag">) => {
      store.set({ ...patch, message })
      const doc = context.element("root")?.ownerDocument
      if (doc) announce(message, { doc })
    }

    const blocked = (reason: string, command?: BoardCommand) => {
      say(reason)
      if (command) context.options().onBlocked?.(reason, command)
      return false
    }
    const policy = (command: BoardCommand, state = store.get()) => {
      if (!canEdit(state)) return state.saveState.status === "saving" ? "Wait for the current change to save." : "This board is read-only."
      if (command.type === "move-cards") {
        const { from, to } = command.move
        if (state.visibleCardIds && (from.some(item => item.columnId === to.columnId) || to.index !== fullCount(state, to.columnId))) {
          return "Clear filters to reorder cards."
        }
        const reason = capacityReason(state.value, to.columnId, from.filter(item => item.columnId !== to.columnId).length, state.wipMode)
        if (reason) return reason
      }
      if (command.type === "add-card") {
        const reason = capacityReason(state.value, command.columnId, 1, state.wipMode)
        if (reason) return reason
      }
      if (command.type === "remove-column" && fullCount(state, command.columnId)) return "Move the cards out before removing this column."
      const result = context.options().canApply?.(command, state.value)
      return typeof result === "string" ? result || "The board policy blocked this action." : undefined
    }

    const currentFocus = () => context.element("root")?.ownerDocument.activeElement ?? undefined
    const mayRestore = (origin?: Element) => {
      const root = context.element("root")
      const node = currentFocus()
      return !!root && (!node || node === root.ownerDocument.body || node === origin || root.contains(node))
    }
    const cardControl = (id: string | undefined) => {
      if (!id) return
      return context.element("card-handle", id) ??
        context.element("card", id)?.querySelector<HTMLElement>('[data-slot="kanban-actions"] button[aria-haspopup="menu"]') ?? undefined
    }
    const showColumn = (id: string) => {
      if (!has(store.get().value.columns, id)) return false
      if (activeColumn(store.get()) !== id) store.set({ activeColumn: id })
      return true
    }
    const focusPart = (
      find: () => HTMLElement | undefined,
      direct: boolean,
      fallback: () => HTMLElement | undefined,
    ) => {
      if (!direct) {
        keepFocus(() => find() ?? fallback())
        return
      }
      const focusVisible = () => {
        const target = find()
        if (!target?.getClientRects().length) return false
        target.focus()
        return true
      }
      if (focusVisible()) return
      const doc = context.element("root")?.ownerDocument
      const origin = doc?.activeElement
      // A keyboard jump can reveal a folded or virtual destination on the next paint.
      doc?.defaultView?.requestAnimationFrame(() => {
        if (doc.activeElement !== origin && doc.activeElement !== doc.body) return
        if (!focusVisible()) fallback()?.focus()
      })
    }
    const focusHeader = (id: string, direct = false) => {
      showColumn(id)
      focusPart(() => context.element("column-header", id), direct, () => context.element("add-trigger", ""))
    }
    const focusCard = (id: string | undefined, direct = false) => {
      if (!id) return false
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!location) return false
      const { columnId } = location
      showColumn(columnId)
      const visible = visibleKanbanCards(state, columnId)
      const index = visible.indexOf(id)
      if (index < 0 || state.collapsed.includes(columnId)) {
        focusHeader(columnId, direct)
        return true
      }
      store.set({ focus: { ...store.get().focus, [columnId]: id } })
      scrollers.get(columnId)?.virtualizer?.scrollToIndex(index)
      flushWindows()
      focusPart(() => cardControl(id), direct, () => context.element("column-header", columnId))
      return true
    }
    const tellMove = (move: Move, state: KanbanState) => {
      const where = columnName(state, move.to.columnId)
      const position = move.to.index + 1
      const limit = state.value.columns[move.to.columnId]?.wipLimit
      const arriving = move.from.filter(item => item.columnId !== move.to.columnId).length
      const total = fullCount(state, move.to.columnId) + arriving
      const tally = limit === undefined ? "" : ` ${where} has ${total} of ${limit}.`
      return (move.cardIds.length > 1
        ? `Moved ${move.cardIds.length} cards to ${where}, positions ${position}–${position + move.cardIds.length - 1}.`
        : `Moved ${cardName(state, move.cardIds[0] ?? "")} to ${where}, position ${position}.`) + tally
    }

    const commit = (command: BoardCommand, reason: ValueReason, event?: Event, source?: ChangeSource, holdEditor = false) => {
      const state = store.get()
      const denied = policy(command, state)
      if (denied) return blocked(denied, command)
      const next = applyBoardCommand(state.value, command)
      if (next === state.value) return true
      const operationId = `${context.id}-${++sequence}`
      const origin = currentFocus()
      const lead = command.type === "move-cards" ? command.move.cardIds[0] : undefined
      if (lead && event) pendingMove = { operationId, id: lead, focus: origin }
      if (!change("value", next, { reason, event, ...(source ? { source } : {}), operationId, command })) {
        if (pendingMove?.operationId === operationId) pendingMove = undefined
        return blocked("The application canceled this change.", command)
      }
      if (command.type === "move-cards") say(tellMove(command.move, state))
      settleDraft(store, () => store.get().value, state.value, () => {
        if (store.get().value === state.value) {
          if (context.options().value !== undefined) {
            if (pendingMove?.operationId === operationId) pendingMove = undefined
            say("The application kept the previous board order.")
          }
          return
        }
        if (!event || holdEditor || !mayRestore(origin)) return
        switch (command.type) {
          case "move-cards": focusCard(command.move.cardIds[0]); break
          case "move-column":
          case "rename-column": focusHeader(command.columnId); break
          case "add-column": focusHeader(command.columnId); break
          case "add-card": focusCard(command.cardId); break
          case "rename-card": focusCard(command.cardId); break
          case "remove-card": {
            const order = state.value.cardOrder[command.columnId] ?? emptyIds
            const index = order.indexOf(command.cardId)
            if (!focusCard(order[index + 1] ?? order[index - 1])) focusHeader(command.columnId)
            break
          }
          case "remove-column": {
            const index = state.value.columnOrder.indexOf(command.columnId)
            focusHeader(state.value.columnOrder[index + 1] ?? state.value.columnOrder[index - 1] ?? "")
            break
          }
        }
      })
      return true
    }
    const moveCards = (ids: string[], columnId: string, index?: number, event?: Event, reason: ValueReason = event ? "move-menu" : "imperative", source?: ChangeSource) => {
      const state = store.get()
      const move = proposeCardMove(state.value, ids, columnId, index, positions(state.value))
      return typeof move === "string" ? blocked(move) : commit({ type: "move-cards", move }, reason, event, source)
    }
    const moveColumn = (columnId: string, to: number, event?: Event, reason: ValueReason = event ? "move-menu" : "imperative", source?: ChangeSource) => {
      const order = store.get().value.columnOrder
      const from = order.indexOf(columnId)
      if (from < 0 || !Number.isInteger(to) || to < 0 || to >= order.length) return blocked("Choose an existing column and a position on the board.")
      return commit({ type: "move-column", columnId, from, to }, reason, event, source)
    }
    const allocate = (kind: "card" | "column") => context.options().getId?.(kind) ?? `${kind}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${++sequence}`}`
    const write = (editor: Editor, title: unknown, event?: Event, holdEditor = false) => {
      const name = cleanTitle(title)
      if (!name) return blocked("Enter a title.")
      const { kind, cardId, columnId } = editor
      const { value } = store.get()
      if (!canEdit(store.get())) return blocked("This board cannot be edited right now.")
      if (kind === "card") {
        const location = cardId ? positions(value).get(cardId) : undefined
        if (cardId && !location) return blocked("This card no longer exists.")
        const column = location?.columnId ?? columnId ?? ""
        if (!has(value.columns, column)) return blocked("Choose an existing column.")
        const id = cardId ?? allocate("card")
        if (!validId(id) || (!cardId && (has(value.cards, id) || has(value.columns, id)))) return blocked("The new card needs a unique ID.")
        const type = cardId ? "rename-card" : "add-card"
        if (cardId && value.cards[cardId]?.title === name) return true
        return commit({ type, cardId: id, columnId: column, title: name }, type, event, undefined, holdEditor)
      }
      if (columnId !== undefined && !has(value.columns, columnId)) return blocked("This column no longer exists.")
      const id = columnId ?? allocate("column")
      if (!validId(id) || (columnId === undefined && (has(value.columns, id) || has(value.cards, id)))) return blocked("The new column needs a unique ID.")
      const type = columnId === undefined ? "add-column" : "rename-column"
      if (columnId !== undefined && value.columns[columnId]?.title === name) return true
      return commit({ type, columnId: id, title: name }, type, event)
    }

    const setCollapsed = (id: string, collapsed: boolean, event?: Event) => {
      const state = store.get()
      if (state.disabled || !has(state.value.columns, id) || typeof collapsed !== "boolean") return blocked("Choose an available column and a collapse state.")
      if (state.collapsed.includes(id) === collapsed) return true
      const next = collapsed ? [...state.collapsed, id] : state.collapsed.filter(key => key !== id)
      const origin = currentFocus()
      const focus = collapsed
        ? context.element("column-body", id)?.contains(origin ?? null)
        : origin === context.element("collapse-trigger", id)
      const accepted = change("collapsed", next, { reason: event ? "disclosure" : "imperative", event })
      if (accepted && focus) keepFocus(() => context.element("collapse-trigger", id) ?? context.element("column-header", id))
      return accepted || blocked("The application canceled this change.")
    }
    const requestRemoval = (kind: Removal["kind"], id: string) => {
      const state = store.get()
      if (!canEdit(state)) return blocked("This board cannot be edited right now.")
      if (kind === "card" ? !has(state.value.cards, id) : !has(state.value.columns, id)) return blocked(`This ${kind} no longer exists.`)
      if (kind === "column" && fullCount(state, id)) {
        return blocked("Move the cards out before removing this column.", { type: "remove-column", columnId: id })
      }
      removalTrigger = currentFocus() as HTMLElement | undefined
      store.set({ removal: { kind, id } })
      return true
    }
    const remove = (kind: Removal["kind"], id: string, event?: Event) => {
      const state = store.get()
      const columnId = kind === "card" ? positions(state.value).get(id)?.columnId : id
      if (!columnId || !has(state.value.columns, columnId)) return blocked(`This ${kind} no longer exists.`)
      return kind === "card"
        ? commit({ type: "remove-card", cardId: id, columnId }, "remove-card", event)
        : commit({ type: "remove-column", columnId }, "remove-column", event)
    }
    const edit = (kind: Editor["kind"], columnId?: string, cardId?: string, placement?: Editor["placement"]) => {
      if (!canEdit(store.get())) return
      editorTrigger = currentFocus() as HTMLElement | undefined
      store.set({ editor: { kind, columnId, cardId, placement } })
    }
    const closeEditor = () => {
      store.set({ editor: null })
      keepFocus(() => editorTrigger?.isConnected ? editorTrigger : undefined)
    }
    const closeRemoval = () => {
      store.set({ removal: null })
      keepFocus(() => removalTrigger?.isConnected ? removalTrigger : undefined)
    }
    const requireAgentResult = (accepted: boolean, event?: Event) => {
      if (!accepted && !event) throw new Error(store.get().message || "The board order is already current.")
      return accepted
    }

    let rangeColumn = ""
    const selection = createSelection(context, {
      key: "selected",
      multiple: () => true,
      order: () => visibleKanbanCards(store.get(), rangeColumn),
      set: (ids, details) => change("selected", safeView(ids, store.get().value.cards), details),
    })
    const selectCard = (id: string, event?: Event) => {
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!state.selectable || state.disabled || !location) return
      rangeColumn = location.columnId
      selection.toggle(id, { reason: "item-press", event })
    }
    const clearSelection = (event?: Event) => {
      if (!store.get().selected.length || store.get().disabled) return
      selection.setAnchor(null)
      change("selected", [], { reason: "clear", event })
    }

    let columnSource: ChangeSource | undefined
    let movingColumn = ""
    const reorder = createReorder(context, {
      slot: "column",
      key: "columnOrder",
      draft: "columnDraft",
      set: (next, details) => !!movingColumn && moveColumn(
        movingColumn, next.indexOf(movingColumn), details.event,
        columnSource ? "drag" : details.reason, columnSource,
      ),
      orientation: () => "horizontal",
      disabled: () => !canEdit(store.get()) || !store.get().allowColumnDrag || !!store.get().visibleCardIds,
      label: (id) => columnName(store.get(), id),
    })

    const layout = (id: string) => {
      const state = store.get()
      const ids = visibleKanbanCards(state, id)
      const old = layouts.get(id)
      if (old?.ids === ids) return old
      const measured = heights.get(id)
      const estimate = state.windowing ? state.windowing.estimatedCardHeight : 76
      const gap = state.windowing ? scrollers.get(id)?.gap ?? 0 : 0
      const ends = [0]
      for (const key of ids) ends.push(ends[ends.length - 1]! + (measured?.get(key) ?? estimate) + gap)
      const result = { ids, ends }
      layouts.set(id, result)
      return result
    }
    // Keep committed motion in the DOM binding so every adapter can use the same geometry.
    const bindBoardMotion = (el: HTMLElement) => {
      const win = el.ownerDocument.defaultView
      if (!win) return
      const reduce = win.matchMedia("(prefers-reduced-motion: reduce)")
      const cards = () => [...el.querySelectorAll<HTMLElement>("[data-slot=kanban-card][data-card-id]")]
        .filter(card => card.closest("[data-slot=kanban]") === el)
      let frame = 0
      let pending: { boxes: Map<string, DOMRect>; value: KanbanValue; pointerId?: string; awaitValue?: boolean } | undefined
      let waitFrames = 0
      const exits = new Set<() => void>()
      let previous = store.get()
      let pointerId: string | undefined
      const clear = (card: HTMLElement) => {
        card.removeAttribute("data-kanban-flip")
        card.style.removeProperty("--kanban-flip-x")
        card.style.removeProperty("--kanban-flip-y")
      }
      const play = () => {
        if (!pending) return
        const next = store.get().value
        // A drop recorded the board as it was painted; wait for the moved value before playing.
        if (pending.awaitValue && next === pending.value) return
        const items = cards()
        const expected = positions(next)
        const lastIndex = new Map<string, number>()
        const ready = items.every((card) => {
          const where = expected.get(card.dataset.cardId!)
          if (!where || where.columnId !== card.dataset.columnId) return false
          const last = lastIndex.get(where.columnId) ?? -1
          lastIndex.set(where.columnId, where.index)
          return last < where.index
        })
        if (!ready) return
        const { boxes, value, pointerId } = pending
        pending = undefined
        win.cancelAnimationFrame(frame)
        frame = 0
        if (reduce.matches) return
        // Cancel an interrupted transition before measuring the new layout. The first
        // measurement already recorded its current on-screen position.
        for (const card of items) clear(card)
        const moving: { card: HTMLElement; x: number; y: number }[] = []
        const arriving: HTMLElement[] = []
        for (const card of items) {
          const id = card.dataset.cardId!
          if (id === pointerId || !next.cards[id] || !card.getClientRects().length) continue
          const old = boxes.get(id)
          if (!old) {
            if (!has(value.cards, id)) arriving.push(card)
            continue
          }
          const rect = card.getBoundingClientRect()
          const x = old.left - rect.left
          const y = old.top - rect.top
          if (Math.abs(x) >= 1 || Math.abs(y) >= 1) moving.push({ card, x, y })
        }
        for (const { card, x, y } of moving) {
          card.style.setProperty("--kanban-flip-x", `${x}px`)
          card.style.setProperty("--kanban-flip-y", `${y}px`)
          card.dataset.kanbanFlip = "from"
        }
        if (moving.length) {
          // Flush the inverse positions once, then let CSS own the transition.
          void el.offsetWidth
          for (const { card } of moving) card.dataset.kanbanFlip = "to"
        }
        for (const card of arriving) {
          const id = card.dataset.cardId!
          const where = expected.get(id)
          const appended = where && !store.get().windowing &&
            where.index >= (value.cardOrder[where.columnId]?.length ?? 0)
          card.dataset.kanbanFlip = appended ? "grow" : "enter"
        }
      }
      const atPaint = () => {
        frame = 0
        play()
        if (!pending) return
        if (++waitFrames < (pending.awaitValue ? 24 : 3)) frame = win.requestAnimationFrame(atPaint)
        else pending = undefined
      }
      const exit = (card: HTMLElement) => {
        const rect = card.getBoundingClientRect()
        if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= win.innerWidth || rect.top >= win.innerHeight) return
        const layer = bindDragPreview(card, { x: rect.left, y: rect.top })
        const styles = win.getComputedStyle(el)
        const speed = Number.parseFloat(styles.getPropertyValue("--kf-speed")) || 1
        layer.el.style.setProperty("--kf-speed", String(speed))
        layer.el.removeAttribute("data-card-id")
        layer.el.dataset.kanbanExit = ""
        const done = () => {
          win.clearTimeout(timer)
          layer.remove()
          exits.delete(done)
        }
        const timer = win.setTimeout(done, 180 * speed + 30)
        exits.add(done)
      }
      /* A card picked up from the keyboard floats as a copy that springs to the open slot on every
         arrow press, then settles into the card's new place on drop or back home on cancel. */
      type Lift = {
        id: string; layer: ReturnType<typeof bindDragPreview>; left: number; top: number
        x: number; y: number; vx: number; vy: number; last: number; until: number; frame: number; ending: number
      }
      let lift: Lift | undefined
      const durationScale = () => Number.parseFloat(win.getComputedStyle(el).getPropertyValue("--kf-speed")) || 1
      const finishLift = () => {
        const done = lift
        if (!done) return
        lift = undefined
        win.cancelAnimationFrame(done.frame)
        for (const card of el.querySelectorAll<HTMLElement>("[data-kanban-lifted],[data-kanban-landing]")) reveal(card)
        done.layer.remove()
        el.ownerDocument.removeEventListener("scroll", kickLift, true)
      }
      const liftTarget = (current: Lift) => {
        const drag = store.get().drag
        const card = context.element("card", current.id)
        if (!current.ending && drag?.id === current.id && drag.target && !drag.target.blocked) {
          const slot = slotRect(drag.target.columnId)
          if (slot) return { ...slot, card }
        }
        const rect = card?.getBoundingClientRect()
        return rect && rect.width ? { left: rect.left, top: rect.top, card } : undefined
      }
      const stepLift = (now: number) => {
        const current = lift
        if (!current) return
        current.frame = 0
        const dt = Math.min(0.032, Math.max(0.001, (now - current.last) / 1000))
        current.last = now
        const to = liftTarget(current)
        if (!to) { finishLift(); return }
        if (current.ending) {
          to.card?.setAttribute("data-kanban-landing", "")
          to.card?.setAttribute("data-kanban-lifted", "")
        }
        const scale = durationScale()
        const flourish = Number(win.getComputedStyle(el).getPropertyValue("--kf-flourish")) > 0
        const k = 380 / (scale * scale)
        const c = 2 * Math.sqrt(k) * (flourish ? 0.78 : 1)
        const ex = to.left - current.x
        const ey = to.top - current.y
        current.vx += (k * ex - c * current.vx) * dt
        current.vy += (k * ey - c * current.vy) * dt
        current.x += current.vx * dt
        current.y += current.vy * dt
        const still = Math.abs(ex) < 0.5 && Math.abs(ey) < 0.5 && Math.abs(current.vx) < 20 && Math.abs(current.vy) < 20
        if (still) { current.x = to.left; current.y = to.top; current.vx = 0; current.vy = 0 }
        current.layer.move(current.x, current.y)
        if (still && now >= current.until) {
          if (current.ending) finishLift()
          return
        }
        if (current.ending && now - current.ending > 1200 * scale) { finishLift(); return }
        current.frame = win.requestAnimationFrame(stepLift)
      }
      function kickLift() {
        if (!lift) return
        // Neighbours glide for a while after each change; keep chasing the slot until they rest.
        lift.until = performance.now() + 420 * durationScale()
        if (!lift.frame) { lift.last = performance.now(); lift.frame = win!.requestAnimationFrame(stepLift) }
      }
      liftCard = (id: string) => {
        finishLift()
        if (reduce.matches) return
        const card = context.element("card", id)
        const rect = card?.getBoundingClientRect()
        if (!card || !rect?.width) return
        const layer = bindDragPreview(card, { x: rect.left, y: rect.top })
        cleanCardCopy(layer.el)
        layer.el.setAttribute("data-kanban-preview", "card")
        layer.el.setAttribute("data-kanban-preview-keyboard", "")
        layer.el.dataset.kanbanDensity = store.get().density
        carryVariables(layer.el, el)
        card.setAttribute("data-kanban-lifted", "")
        const now = performance.now()
        lift = { id, layer, left: rect.left, top: rect.top, x: rect.left, y: rect.top, vx: 0, vy: 0, last: now, until: now, frame: 0, ending: 0 }
        el.ownerDocument.addEventListener("scroll", kickLift, { capture: true, passive: true })
      }
      captureDrop = (id: string) => {
        if (reduce.matches) return
        const boxes = new Map<string, DOMRect>()
        for (const card of cards()) if (card.getClientRects().length) boxes.set(card.dataset.cardId!, card.getBoundingClientRect())
        pending = { boxes, value: store.get().value, pointerId: id, awaitValue: true }
        waitFrames = 0
        if (!frame) frame = win.requestAnimationFrame(atPaint)
      }
      const observer = new MutationObserver(play)
      observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-column-id", "data-card-id"] })
      const unsubscribe = store.subscribe(() => {
        const state = store.get()
        const before = previous
        previous = state
        if (state.drag?.kind === "card" && (state.drag.pointer || lift?.id === state.drag.id)) pointerId = state.drag.id
        if (lift) {
          if (!lift.ending && state.drag?.id !== lift.id) lift.ending = performance.now()
          kickLift()
        }
        // The pointer copy is still alive after the controlled value arrives.
        const settling = before.drag?.pointer || state.drag?.pointer || cleanupPreview || lift
        if (state.value.cardOrder === before.value.cardOrder && state.value.columnOrder === before.value.columnOrder) return
        if (reduce.matches) return
        if (!pending) {
          const boxes = new Map<string, DOMRect>()
          for (const card of cards()) {
            if (!card.getClientRects().length) continue
            const id = card.dataset.cardId!
            boxes.set(id, card.getBoundingClientRect())
            if (has(before.value.cards, id) && !has(state.value.cards, id)) exit(card)
          }
          pending = { boxes, value: before.value, pointerId: settling ? pointerId : undefined }
          waitFrames = 0
        }
        if (!frame) frame = win.requestAnimationFrame(atPaint)
      })
      const ended = (event: Event) => {
        const card = event.target as HTMLElement
        if ((event.type === "transitionend" && card.dataset?.kanbanFlip === "to" &&
          (event as TransitionEvent).propertyName === "translate") ||
          (event.type === "animationend" && (card.dataset?.kanbanFlip === "enter" || card.dataset?.kanbanFlip === "grow") &&
          ["kf-kanban-enter", "kf-kanban-grow"].includes((event as AnimationEvent).animationName))) clear(card)
      }
      el.addEventListener("transitionend", ended)
      el.addEventListener("animationend", ended)
      return () => {
        liftCard = undefined
        captureDrop = undefined
        finishLift()
        unsubscribe()
        observer.disconnect()
        win.cancelAnimationFrame(frame)
        el.removeEventListener("transitionend", ended)
        el.removeEventListener("animationend", ended)
        for (const card of cards()) clear(card)
        for (const done of exits) done()
      }
    }

    const bindColumnBody = (el: HTMLElement, id: string) => {
      const entry: ColumnScroller = { el }
      scrollers.set(id, entry)
      const activate = () => {
        entry.dispose?.()
        const option = store.get().windowing
        if (!option) return
        const ids = () => visibleKanbanCards(store.get(), id)
        // Rows are measured here rather than by the virtualizer, so each row can carry the list's gap
        // and windowed cards keep the same spacing as a plain list.
        const gap = () => {
          if (entry.gap === undefined) {
            const list = context.element("list", id)
            if (!list) return 0
            entry.gap = Number.parseFloat(list.ownerDocument.defaultView!.getComputedStyle(list).rowGap) || 0
          }
          return entry.gap
        }
        const virtualizer = createVirtualizer({
          count: () => ids().length,
          estimate: (index) => (heights.get(id)?.get(ids()[index] ?? "") ?? option.estimatedCardHeight) + gap(),
          key: (index) => ids()[index]!,
          overscan: option.overscan,
          keep: () => {
            const state = store.get()
            return [state.focus[id], state.drag?.id, state.editor?.cardId]
              .map(key => key ? ids().indexOf(key) : -1).filter(index => index >= 0)
          },
        })
        entry.virtualizer = virtualizer
        let shift = 0
        let resizeFrame = 0
        const win = el.ownerDocument.defaultView!
        entry.resize = (key, change) => {
          // Keep the cards in view still when a card above them changes height.
          const row = virtualizer.items().find(item => item.key === key)
          if (row && row.start + row.size <= el.scrollTop) shift += change
          if (resizeFrame) return
          resizeFrame = win.requestAnimationFrame(() => {
            resizeFrame = 0
            virtualizer.reset()
            if (shift) el.scrollTop += shift
            shift = 0
          })
        }
        const update = () => {
          const items = virtualizer.items()
          const size = virtualizer.size()
          const previous = pendingWindows.get(id) ?? store.get().windows[id]
          if (previous?.items !== items || previous.size !== size) publishWindow(id, { items, size }, el)
        }
        const disconnect = virtualizer.connect(el)
        const unsubscribe = virtualizer.subscribe(update)
        update()
        entry.dispose = () => {
          win.cancelAnimationFrame(resizeFrame)
          entry.resize = undefined
          unsubscribe()
          disconnect()
          pendingWindows.delete(id)
          entry.virtualizer = undefined
        }
      }
      activate()
      let configuration = store.get().windowing
      let width = el.clientWidth
      const observer = new ResizeObserver(() => {
        if (!el.clientWidth || el.clientWidth === width) return
        width = el.clientWidth
        entry.gap = undefined
        heights.delete(id)
        layouts.delete(id)
        entry.virtualizer?.reset()
      })
      observer.observe(el)
      const unsubscribe = store.subscribe((_live, _delivered, keys) => {
        const state = store.get()
        if (keys.includes("windowing")) {
          const option = state.windowing
          if (Boolean(option) !== Boolean(configuration) || (option && configuration &&
            (option.overscan !== configuration.overscan || option.estimatedCardHeight !== configuration.estimatedCardHeight))) {
            configuration = option
            activate()
          }
        }
        if (keys.includes("density")) {
          entry.gap = undefined
          heights.delete(id)
          layouts.delete(id)
          entry.virtualizer?.reset()
        }
        if (keys.some(key => key === "value" || key === "visibleCardIds" || key === "focus" || key === "editor" || key === "collapsed")) entry.virtualizer?.refresh()
      })
      return () => {
        unsubscribe()
        observer.disconnect()
        entry.dispose?.()
        scrollers.delete(id)
        layouts.delete(id)
        heights.delete(id)
      }
    }
    const recovery = createFocusRecovery<{ columnId: string; index: number }>({
      fallback: ({ key, props }) => {
        const state = store.get()
        const location = positions(state.value).get(key)
        if (location) {
          return cardControl(key) ?? context.element("column-header", location.columnId)
        }
        const order = state.value.cardOrder[props.columnId] ?? emptyIds
        return cardControl(order[props.index] ?? order[props.index - 1]) ??
          context.element("column-header", props.columnId)
      },
    })
    const bindCard = (el: HTMLElement, id: string) => {
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!location) return
      const { columnId } = location
      const recover = recovery.bind(el, { key: id, props: location })
      if (!state.windowing) return recover
      // The row's height is the card's; the column adds its gap (see bindColumnBody).
      const observer = new ResizeObserver(() => {
        const size = el.getBoundingClientRect().height / (el.currentCSSZoom || 1)
        if (!size) return
        let sizes = heights.get(columnId)
        if (!sizes) heights.set(columnId, sizes = new Map())
        const before = sizes.get(id)
        if (before === size) return
        sizes.set(id, size)
        layouts.delete(columnId)
        scrollers.get(columnId)?.resize?.(id, size - (before ?? (store.get().windowing || { estimatedCardHeight: size }).estimatedCardHeight))
      })
      observer.observe(el)
      return () => {
        observer.disconnect()
        recover()
      }
    }

    const dropLimit = (state: KanbanState, id: string, ids: string[]) =>
      fullCount(state, id) - ids.filter(card => positions(state.value).get(card)?.columnId === id).length
    const candidate = (columnId: string, index: number) => {
      const state = store.get()
      const drag = state.drag
      if (!drag || (drag.target?.columnId === columnId && drag.target.index === index)) return
      const move = drag.kind === "card" ? proposeCardMove(state.value, drag.ids, columnId, index, positions(state.value)) : undefined
      const denied = typeof move === "string" ? move : move ? policy({ type: "move-cards", move }) : undefined
      const atCapacity = denied && move && typeof move !== "string" && capacityReason(state.value, columnId,
        move.from.filter(item => item.columnId !== columnId).length, state.wipMode) === denied
      const draft = { ...drag, target: { columnId, index, blocked: denied, ...(atCapacity ? { atCapacity: true as const } : {}) } }
      const moved = drag.target?.columnId !== columnId || drag.target?.blocked !== denied
      if (moved || !drag.pointer) say(aimMessage({ ...state, drag: draft }, columnId, index), { drag: draft })
      else store.set({ drag: draft })
    }
    const aimMessage = (state: KanbanState, columnId: string, index: number) => {
      const name = columnName(state, columnId)
      if (state.drag?.kind !== "card") return `${name}, position ${index + 1}.`
      const { projected, count, limit, over, blocked } = kanbanProjection(state, columnId)
      if (blocked) {
        if (state.drag.target?.atCapacity && limit !== undefined) return `${name} is full, ${count} of ${limit}. Drop blocked.`
        return blocked
      }
      const where = `${name}, position ${index + 1} of ${projected}.`
      if (limit === undefined) return where
      return over
        ? `${where} ${name} will be over its limit, ${projected} of ${limit}.`
        : `${where} ${name} will have ${projected} of ${limit}.`
    }
    const grabCard = (id: string, pointer: boolean) => {
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!canEdit(state) || state.visibleCardIds || !state.allowCardDrag || !location || state.columnDraft || state.drag) return false
      const ids = state.selectable && state.selected.includes(id)
        ? state.selected.filter(card => positions(state.value).has(card))
        : [id]
      const index = Math.min(location.index, dropLimit(state, location.columnId, ids))
      const target = { columnId: location.columnId, index }
      let size = 0
      let previewSize = 0
      for (const card of ids) {
        const el = context.element("card", card)
        if (!el) continue
        const height = el.getBoundingClientRect().height / (el.currentCSSZoom || 1)
        size += height
        if (card === id) previewSize = height
      }
      const name = ids.length > 1 ? `${ids.length} cards` : cardName(state, id)
      if (!pointer && ids.length === 1) liftCard?.(id)
      say(`Picked up ${name}, ${columnName(state, location.columnId)}, ${location.index + 1} of ${fullCount(state, location.columnId)}.`,
        { drag: { kind: "card", id, ids, pointer, target, size, previewSize } })
      return true
    }
    const cancelCard = (restore: boolean) => {
      const state = store.get()
      if (!state.drag) return
      store.set({ drag: null })
      say(`Move canceled. ${state.drag.kind === "card" ? cardName(state, state.drag.id) : columnName(state, state.drag.id)} is back in place.`)
      if (restore) {
        if (state.drag.kind === "card") focusCard(state.drag.id)
        else focusHeader(state.drag.id)
      }
    }
    const dropCard = (event: Event, source?: ChangeSource) => {
      const drag = store.get().drag
      if (!drag?.target || drag.target.blocked) {
        if (drag?.target?.blocked) {
          const move = proposeCardMove(store.get().value, drag.ids, drag.target.columnId, drag.target.index, positions(store.get().value))
          if (typeof move !== "string") blocked(drag.target.blocked, { type: "move-cards", move })
          store.set({ drag: null })
          focusCard(drag.id)
        } else cancelCard(true)
        return false
      }
      captureDrop?.(drag.id)
      const accepted = moveCards(drag.ids, drag.target.columnId, drag.target.index, event, drag.pointer ? "drag" : "move-key", source)
      store.set({ drag: null })
      if (!accepted) focusCard(drag.id)
      return accepted
    }
    const focusHandle = (id: string) => {
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!location || state.focus[location.columnId] === id) return
      showColumn(location.columnId)
      store.set({ focus: { ...store.get().focus, [location.columnId]: id } })
    }
    const keyCard = (event: KeyboardEvent, id: string) => {
      const state = store.get()
      const location = positions(state.value).get(id)
      if (!location || state.disabled || event.altKey || event.metaKey || event.ctrlKey) return
      const { key } = event
      if (key === "Tab" || key === "Escape") {
        if (state.drag && !state.drag.pointer) {
          if (key === "Escape") event.preventDefault()
          cancelCard(key === "Escape")
        }
        return
      }
      if (key === "F2" && !state.drag && canEdit(state)) {
        event.preventDefault()
        edit("card", location.columnId, id)
        return
      }
      if (key === " " || key === "Enter") {
        if (state.drag?.pointer || !state.allowCardDrag || !canEdit(state) || state.visibleCardIds) return
        event.preventDefault()
        if (state.drag) dropCard(event)
        else grabCard(id, false)
        return
      }
      const rtl = isRTL(context.element("root")) ? -1 : 1
      const dx = key === "ArrowLeft" ? -rtl : key === "ArrowRight" ? rtl : 0
      const dy = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0
      if (!dx && !dy && key !== "Home" && key !== "End") return
      event.preventDefault()
      const target = state.drag?.target
      const from = target?.columnId ?? location.columnId
      const column = dx ? state.value.columnOrder[state.value.columnOrder.indexOf(from) + dx] : from
      if (!column) return
      const visible = visibleKanbanCards(state, column)
      const end = state.drag ? dropLimit(state, column, state.drag.ids) : visible.length - 1
      const row = target?.index ?? visibleKanbanCards(state, from).indexOf(id)
      const index = key === "Home" ? 0 : key === "End" ? end : Math.max(0, Math.min(end, row + dy))
      if (state.drag) {
        candidate(column, state.collapsed.includes(column) ? end : index)
        // Keep the grabbed handle mounted and focused on narrow boards.
        if (column === activeColumn(state)) scrollers.get(column)?.virtualizer?.scrollToIndex(index)
      } else if (visible[index] && !state.collapsed.includes(column)) {
        const next = visible[index]
        if (event.shiftKey && dy && state.selectable) {
          if (rangeColumn !== column) selection.setAnchor(null)
          rangeColumn = column
          selection.extend(next, { reason: "range", from: id, event })
        } else selection.setAnchor(null)
        focusCard(next, true)
      } else focusHeader(column, true)
    }
    const keyColumn = (event: KeyboardEvent, id: string) => {
      const state = store.get()
      if (!canEdit(state) || !state.allowColumnDrag || state.visibleCardIds || state.drag) return
      movingColumn = state.columnDraft?.key ?? id
      reorder.keydown(event, id)
    }

    const pointerDown = (event: PointerEvent, id: string, kind: Drag["kind"]) => {
      const state = store.get()
      const viewport = context.element("viewport")
      const source = context.element(kind === "card" ? "card" : "column-header", id)
      if (!viewport || !source || event.button !== 0 || !event.isPrimary || state.drag || state.columnDraft ||
        !canEdit(state) || state.visibleCardIds || !(kind === "card" ? state.allowCardDrag : state.allowColumnDrag)) return
      cleanupPointer?.()
      cleanupPreview?.()
      const input: ChangeSource = event.pointerType === "touch" ? "touch" : event.pointerType === "pen" ? "pen" : "mouse"
      const hold = input === "touch" && kind === "card" && !(event.target as Element | null)?.closest("[data-slot=kanban-card-handle]")
      const doc = viewport.ownerDocument
      const win = doc.defaultView!
      const rtl = isRTL(viewport) ? -1 : 1
      const root = context.element("root") ?? viewport
      let x = event.clientX
      let y = event.clientY
      let preview: ReturnType<typeof bindDragPreview> | undefined
      let origin: DOMRect | undefined
      let frame = 0
      let started = false
      let moved = false
      let edge = 0
      let since = 0
      let edgeLatched = false
      let refreshTarget = false
      let lastColumn: string | undefined
      let slotObserver: MutationObserver | undefined
      const stop = () => {
        win.cancelAnimationFrame(frame)
        frame = 0
        slotObserver?.disconnect()
      }
      const resolve = () => {
        const hit = doc.elementFromPoint(x, y)?.closest<HTMLElement>("[data-slot=kanban-column]")
        const columnId = hit && viewport.contains(hit) ? hit.dataset.columnId : undefined
        lastColumn = columnId
        const next = store.get()
        const drag = next.drag
        if (!drag) return
        if (!columnId) {
          if (drag.target) store.set({ drag: { ...drag, target: null } })
          return
        }
        if (kind === "column") {
          const index = next.value.columnOrder.indexOf(columnId)
          candidate(columnId, index)
          return
        }
        const body = scrollers.get(columnId)?.el
        const limit = dropLimit(next, columnId, drag.ids)
        if (!body || next.collapsed.includes(columnId)) {
          candidate(columnId, limit)
          return
        }
        const rect = body.getBoundingClientRect()
        // Aim with the middle of the card in the hand, so neighbours step aside as it covers them
        // rather than when the pointer, held near the card's top, finally reaches them.
        const probe = origin ? y - event.clientY + origin.top + origin.height / 2 : y
        if (probe < rect.top) {
          candidate(columnId, 0)
          return
        }
        let boundary = 0
        if (next.windowing) {
          const list = context.element("list", columnId)
          const offset = (probe - (list?.getBoundingClientRect().top ?? rect.top)) / (body.currentCSSZoom || 1)
          const row = next.windows[columnId]?.items.find(item => offset >= item.start && offset < item.start + item.size)
          boundary = row
            ? row.index + (offset >= row.start + row.size / 2 ? 1 : 0)
            : insertionAt(offset, layout(columnId).ends)
        } else {
          const cards = body.querySelectorAll<HTMLElement>("[data-slot=kanban-card]")
          // In its own column a single card trades places with a neighbour halfway across it: the
          // line sits between the neighbour's middle and the middle of the slot beside it.
          const own = drag.ids.length === 1 && positions(next.value).get(drag.id)?.columnId === columnId
            ? context.element("card", drag.id) : undefined
          const held = own?.getBoundingClientRect().height ?? 0
          const gap = own ? Number.parseFloat(win.getComputedStyle(own.parentElement ?? own).rowGap) || 0 : 0
          let below = false
          for (const card of cards) {
            if (card === own) { below = true; continue }
            const box = card.getBoundingClientRect()
            const transform = win.getComputedStyle(card).transform
            const shift = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42 * (card.currentCSSZoom || 1)
            const top = box.top - shift
            const bottom = box.bottom - shift
            const line = !own ? (top + bottom) / 2
              : below ? top + (box.height - held - gap) / 2
              : bottom + (gap + held - box.height) / 2
            if (probe < line) break
            boundary++
          }
          if (own) {
            candidate(columnId, Math.max(0, Math.min(limit, boundary)))
            return
          }
        }
        const excluded = drag.ids.filter(card => {
          const position = positions(next.value).get(card)
          return position?.columnId === columnId && position.index < boundary
        }).length
        candidate(columnId, Math.max(0, Math.min(limit, boundary - excluded)))
      }
      // The card in the hand rides with the pointer exactly; the slot shows where it will land.
      const placePreview = () => {
        if (!preview || !origin) return
        const state = store.get()
        const column = state.drag?.target?.columnId
        const reason = kind === "card" && column ? context.element("column-reason", column) : undefined
        const notice = reason?.hasAttribute("data-open") ? reason.getBoundingClientRect() : undefined
        const left = origin.left + x - event.clientX
        const top = origin.top + y - event.clientY
        const coversNotice = notice && left < notice.right && left + origin.width > notice.left &&
          top < notice.bottom && top + origin.height > notice.top
        preview.move(x, coversNotice ? y + notice.bottom - top + 4 : y)
        return Boolean(reason?.getAnimations().some(animation => animation.playState === "running"))
      }
      const scroll = (now: number) => {
        frame = 0
        const bounds = viewport.getBoundingClientRect()
        const refresh = refreshTarget
        refreshTarget = false
        const outside = x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom
        const step = (at: number, min: number, max: number) =>
          at < min + 40 ? -Math.ceil((min + 40 - at) / 4) : at > max - 40 ? Math.ceil((at - max + 40) / 4) : 0
        let scrolled = false
        if (!outside) {
          const dx = step(x, bounds.left, bounds.right)
          const body = lastColumn && scrollers.get(lastColumn)?.el
          if (body && kind === "card") {
            const rect = body.getBoundingClientRect()
            if (y >= rect.top && y <= rect.bottom) {
              const before = body.scrollTop
              body.scrollTop += step(y, rect.top, rect.bottom)
              scrolled = body.scrollTop !== before
            }
          }
          if (dx) {
            const before = viewport.scrollLeft
            viewport.scrollLeft += dx
            scrolled ||= viewport.scrollLeft !== before
          }
          const mobile = win.getComputedStyle(viewport).getPropertyValue("--kanban-single-column").trim() === "1"
          const direction = mobile ? Math.sign(dx) * rtl : 0
          if (!mobile || (x >= bounds.left + 56 && x <= bounds.right - 56)) edgeLatched = false
          if (direction !== edge) { edge = direction; since = now }
          if (!edgeLatched && edge && now - since >= 550) {
            const next = store.get()
            const from = next.value.columnOrder.indexOf(activeColumn(next) ?? "")
            const column = next.value.columnOrder[from + edge]
            if (column) {
              showColumn(column)
              edgeLatched = true
              refreshTarget = true
            }
            since = now
          }
          if (scrolled || refresh) resolve()
        }
        const slotMoving = placePreview()
        if (scrolled || slotMoving || (!outside && (refreshTarget || (edge && !edgeLatched)))) follow()
      }
      const follow = () => { if (!frame) frame = win.requestAnimationFrame(scroll) }
      const endPreview = (target: () => HTMLElement | undefined, expectedColumn?: string) => {
        if (!preview) return
        const layer = preview
        preview = undefined
        if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) { layer.remove(); return }
        let timer: number | undefined
        let landing: HTMLElement | undefined
        const clear = () => {
          win.clearTimeout(timer)
          reveal(landing)
          layer.remove()
          if (cleanupPreview === clear) cleanupPreview = undefined
        }
        cleanupPreview = clear
        let tries = 0
        const settle = () => {
          if (cleanupPreview !== clear) return
          const el = target()
          if (expectedColumn && el?.dataset.columnId !== expectedColumn && ++tries < 3) {
            win.requestAnimationFrame(settle)
            return
          }
          const to = el?.getBoundingClientRect()
          const near = to && to.width && to.height && to.right > 0 && to.left < win.innerWidth && to.bottom > 0 && to.top < win.innerHeight
          // Fly the copy from where it was let go into the card's new place. The card waits
          // under it, unseen, so the board never shows the card twice.
          if (near) {
            const style = win.getComputedStyle(layer.el)
            const left = Number.parseFloat(style.left)
            const top = Number.parseFloat(style.top)
            const rect = layer.el.getBoundingClientRect()
            const transform = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform)
            const current = style.translate.split(/\s+/).map(Number.parseFloat)
            const baseX = Number.isFinite(left) ? left + transform.m41 : rect.left - (current[0] || 0)
            const baseY = Number.isFinite(top) ? top + transform.m42 : rect.top - (current[1] || 0)
            layer.el.style.translate = `${to.left - baseX}px ${to.top - baseY}px`
            landing = el
            landing?.setAttribute("data-kanban-landing", "")
          }
          const styles = win.getComputedStyle(viewport)
          const flourished = Number(styles.getPropertyValue("--kf-flourish")) > 0
          layer.el.style.setProperty("--kanban-settle-ease", styles.getPropertyValue(flourished ? "--ease-spring" : "--ease-house"))
          layer.el.dataset.kanbanSettling = near ? "move" : "fade"
          layer.el.addEventListener("transitionend", (event) => {
            if (event.target === layer.el && (event.propertyName === "translate" || event.propertyName === "opacity")) clear()
          })
          const speed = Number.parseFloat(styles.getPropertyValue("--kf-speed")) || 1
          timer = win.setTimeout(clear, 350 * speed + 30)
        }
        win.requestAnimationFrame(settle)
      }
      const settleTarget = () => context.element(kind === "card" ? "card" : "column-header", id)
      const start = () => {
        origin = source.getBoundingClientRect()
        preview = bindDragPreview(source, { x: event.clientX, y: event.clientY })
        if (kind === "card") {
          if (!grabCard(id, true)) { preview.remove(); return false }
        } else {
          movingColumn = id
          if (!reorder.grab(id)) { preview.remove(); return false }
          store.set({ drag: { kind, id, ids: [id], pointer: true, target: null } })
        }
        started = true
        const label = kind === "card" ? cardName(store.get(), id) : columnName(store.get(), id)
        const copy = preview.el
        const count = store.get().drag?.ids.length ?? 1
        if (kind === "column") {
          const text = doc.createElement("span")
          text.textContent = label
          copy.replaceChildren(text)
        } else {
          // The card keeps its own face in the hand; more cards show as a count.
          cleanCardCopy(copy)
          if (count > 1) {
            const badge = doc.createElement("span")
            badge.setAttribute("data-kanban-preview-count", "")
            badge.textContent = String(count)
            copy.append(badge)
          }
        }
        copy.inert = true
        copy.setAttribute("aria-hidden", "true")
        copy.setAttribute("data-kanban-preview", kind)
        copy.dataset.kanbanDensity = store.get().density
        if (count > 1) copy.setAttribute("data-kanban-preview-stack", "")
        carryVariables(copy, root)
        if (kind === "card") {
          // React can paint the next slot after the pointer's frame, especially when the list is windowed.
          slotObserver = new win.MutationObserver(follow)
          slotObserver.observe(viewport, {
            subtree: true, childList: Boolean(store.get().windowing), attributes: true,
            attributeFilter: ["data-drop-before", "data-drop-end", "data-open"],
          })
        }
        follow()
        return true
      }
      const press = hold ? new AbortController() : undefined
      let holdTimer: number | undefined
      const clearPress = () => {
        win.clearTimeout(holdTimer)
        press?.abort()
      }
      const finish = (up: PointerEvent, canceled: boolean) => {
        cleanupPointer = undefined
        stop()
        win.clearTimeout(holdTimer)
        // Keep the touchend guard through this pointerup so a held card doesn't also open.
        if (hold && started) win.setTimeout(clearPress, 0)
        else clearPress()
        if (!started) return
        const returning = canceled || (hold && !moved)
        // A stationary release uses the slot already shown to the user.
        if (!returning && (up.clientX !== x || up.clientY !== y)) {
          x = up.clientX
          y = up.clientY
          resolve()
        }
        const target = store.get().drag?.target
        let destination: string | undefined
        if (returning) {
          if (kind === "column") reorder.cancel()
          cancelCard(!hold || moved)
        } else if (kind === "card") {
          if (dropCard(up, input)) destination = target?.columnId
        } else {
          if (target) {
            reorder.moveTo(target.index)
            columnSource = input
            reorder.drop(up)
            columnSource = undefined
            store.set({ drag: null })
          } else {
            reorder.cancel()
            cancelCard(true)
          }
        }
        endPreview(settleTarget, destination)
      }
      const release = bindDrag(viewport, event, {
        threshold: 4,
        cancelOnEscape: true,
        onStart: () => {
          if (!hold) return start()
          if (started) return true
          clearPress()
          cleanupPointer = undefined
          return false
        },
        onMove: (sample) => {
          moved = true
          x = sample.x
          y = sample.y
          resolve()
          placePreview()
          follow()
        },
        onEnd: finish,
      })
      if (press) {
        // The hold is an input threshold. A swipe remains native until the pickup.
        holdTimer = win.setTimeout(() => { if (!start()) cleanupPointer?.() }, 400)
        const preventTouch = (touch: TouchEvent) => {
          if (started && touch.cancelable && source.contains(touch.target as Node)) touch.preventDefault()
        }
        const listener = { capture: true, signal: press.signal }
        doc.addEventListener("touchmove", preventTouch, { ...listener, passive: false })
        doc.addEventListener("touchend", preventTouch, { ...listener, passive: false })
        doc.addEventListener("contextmenu", (menu) => {
          if (source.contains(menu.target as Node)) menu.preventDefault()
        }, listener)
        doc.addEventListener("keydown", (key) => {
          if (key.key !== "Escape" || !started) return
          key.preventDefault()
          key.stopImmediatePropagation()
          release()
          finish(event, true)
        }, listener)
      }
      cleanupPointer = () => {
        clearPress()
        release()
        stop()
        preview?.remove()
        if (kind === "column" && started) reorder.cancel()
        cleanupPointer = undefined
      }
    }

    let previous = store.get()
    context.onDestroy(store.subscribe((_live, _delivered, keys) => {
      const state = store.get()
      const before = previous
      previous = state
      if (keys.includes("value") || keys.includes("selected") || keys.includes("collapsed")) {
        const selected = safeView(state.selected, state.value.cards)
        const collapsed = safeView(state.collapsed, state.value.columns)
        const patch: Partial<KanbanState> = {}
        if (state.columnOrder !== state.value.columnOrder) patch.columnOrder = state.value.columnOrder
        if (state.selected !== selected) patch.selected = selected
        if (state.collapsed !== collapsed) patch.collapsed = collapsed
        if (Object.keys(patch).length) store.set(patch)
      }
      if ((state.drag || state.columnDraft) &&
        (keys.includes("revision") || keys.includes("readOnly") || keys.includes("disabled") ||
          keys.includes("visibleCardIds") || (keys.includes("value") && cleanupPointer))) {
        cleanupPointer?.()
        reorder.cancel()
        cancelCard(true)
      }
      if (keys.includes("saveState") && state.saveState !== before.saveState) {
        const save = state.saveState
        if (save.status !== "rejected" && before.rollbackColumn) store.set({ rollbackColumn: undefined })
        if (save.status === "saving") say("Saving changes.")
        if (save.status === "saved") say("Changes saved.")
        if (save.status === "rejected") {
          say(save.message)
          store.set({ rollbackColumn: pendingMove?.operationId === save.operationId
            ? positions(state.value).get(pendingMove.id)?.columnId : undefined })
          if (pendingMove?.operationId === save.operationId) {
            const focused = currentFocus()
            const inMovedCard = focused?.closest("[data-card-id]")?.getAttribute("data-card-id") === pendingMove.id
            if (!focused || focused === focused.ownerDocument.body || focused === pendingMove.focus || inMovedCard) focusCard(pendingMove.id)
          }
        }
        if (save.status === "saved" || save.status === "rejected") pendingMove = undefined
      }
      if (keys.includes("selected") && !sameOrder(state.selected, before.selected)) {
        say(state.selected.length ? `${countLabel(state.selected.length)} selected.` : "Selection cleared.")
      }
    }))
    context.onDestroy(() => {
      cleanupPointer?.()
      cleanupPreview?.()
      cancelWindowFrame?.()
      pendingWindows.clear()
    })

    return {
      items: () => kanbanItems(store.get().value),
      moveCard: (cardId: string, columnId: string, index?: number, event?: Event) =>
        requireAgentResult(moveCards([cardId], columnId, index, event), event),
      moveCards: (ids: string[], columnId: string, index?: number, event?: Event) =>
        requireAgentResult(moveCards(ids, columnId, index, event), event),
      moveColumn: (id: string, index: number, event?: Event) => requireAgentResult(moveColumn(id, index, event), event),
      addCard: (columnId: string, title: string, event?: Event) =>
        requireAgentResult(validId(columnId) ? write({ kind: "card", columnId }, title, event) : blocked("Choose an existing column."), event),
      renameCard: (cardId: string, title: string, event?: Event) =>
        requireAgentResult(validId(cardId) ? write({ kind: "card", cardId }, title, event) : blocked("Choose an existing card."), event),
      addColumn: (title: string, event?: Event) => requireAgentResult(write({ kind: "column" }, title, event), event),
      renameColumn: (columnId: string, title: string, event?: Event) =>
        requireAgentResult(validId(columnId) ? write({ kind: "column", columnId }, title, event) : blocked("Choose an existing column."), event),
      setCollapsed: (id: string, collapsed: boolean, event?: Event) => requireAgentResult(setCollapsed(id, collapsed, event), event),
      requestRemoveCard: (id: string, event?: Event) => requireAgentResult(requestRemoval("card", id), event),
      requestRemoveColumn: (id: string, event?: Event) => requireAgentResult(requestRemoval("column", id), event),
      removeCard: (id: string, event?: Event) => remove("card", id, event),
      confirmRemoval: (event?: Event) => {
        const removal = store.get().removal
        if (!removal) return false
        if (!remove(removal.kind, removal.id, event)) return false
        store.set({ removal: null })
        return true
      },
      setColumnLimit: (id: string, limit?: number, event?: Event) => requireAgentResult(
        has(store.get().value.columns, id) && (limit === undefined || Number.isSafeInteger(limit) && limit >= 0)
          ? commit({ type: "set-column-limit", columnId: id, limit }, "set-column-limit", event)
          : blocked("Enter a non-negative whole number for an existing column."), event),
      editorTitle: () => {
        const state = store.get()
        const { editor } = state
        if (!editor) return ""
        if (editor.cardId) return cardName(state, editor.cardId)
        if (editor.kind === "column" && editor.columnId) return columnName(state, editor.columnId)
        return ""
      },
      submitEditor: (title: string, event?: Event, repeat = false) => {
        const editor = store.get().editor
        if (!editor) return false
        const holdEditor = repeat && editor.kind === "card" && !editor.cardId
        if (!write(editor, title, event, holdEditor)) {
          store.set({ editor: { ...editor, error: store.get().message } })
          return false
        }
        store.set({ editor: holdEditor ? { ...editor, error: undefined } : null })
        if (editorTrigger?.isConnected && (editor.kind === "card" ? editor.cardId : editor.columnId)) {
          keepFocus(() => editorTrigger?.isConnected ? editorTrigger : undefined)
        }
        return true
      },
      edit, closeEditor, closeRemoval, showColumn, clearSelection, selectCard,
      focusCard: (id: string | undefined) => focusCard(id, true),
      focusHandle, keyCard, keyColumn, pointerDown, bindBoardMotion, bindColumnBody, bindCard,
      bindColumn: (el: HTMLElement, key: string, props: PickedPart) => reorder.bind(el, { key, props }),
      rootKey: (event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        const state = store.get()
        if (state.editor) {
          event.preventDefault()
          closeEditor()
        } else if (!state.drag && !state.columnDraft && state.selected.length && !(event.target as HTMLElement)?.closest("input,textarea,select,[contenteditable=true],[role=menu],[role=dialog]")) {
          event.preventDefault()
          clearSelection(event)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, KanbanState>({
      role: "region",
      state: (state) => state,
      attrs: (state, { id }) => ({
        id, "aria-label": state.label, "aria-disabled": state.disabled ? "true" : undefined,
        "data-density": state.density, "data-wip-mode": state.wipMode,
        "data-windowed": state.windowing ? "" : undefined, "data-dragging": state.drag || state.columnDraft ? "" : undefined,
        "data-selecting": state.selected.length ? "" : undefined,
        "data-readonly": state.readOnly ? "" : undefined, "data-filtered": state.visibleCardIds ? "" : undefined,
        "data-card-drag": state.drag?.kind === "card" ? state.drag.pointer ? "pointer" : "keyboard" : undefined,
        style: state.drag?.kind === "card" && state.drag.size
          ? css({ "--kanban-drop-size": `${state.drag.size}px`, "--kanban-preview-size": `${state.drag.previewSize || state.drag.size}px`, "--kanban-drop-count": String(state.drag.ids.length) })
          : undefined,
      }),
      bind: (el, { api }) => api.bindBoardMotion(el),
      on: { keydown: (event, { api }) => api.rootKey(event) },
    }),
    viewport: slot({}),
    instructions: slot<{}, { text: string }>({
      state: (state) => ({ text: state.instructions }),
      attrs: (_state, { id }) => ({ id: `${id}-instructions` }),
    }),
    column: slot<PickedPart>({
      props: partValue,
      role: "region",
      present: (state, { key }) => has(state.value.columns, key),
      attrs: (state, { id, key }) => ({
        "aria-labelledby": `${id}-title-${idPart(key)}`,
        "data-column-id": key,
        "data-mobile-active": activeColumn(state) === key ? "" : undefined,
        "data-collapsed": state.collapsed.includes(key) ? "" : undefined,
        "data-wip": wip(state, key),
        "data-dragging": state.drag?.kind === "column" && state.drag.id === key ? "" : undefined,
        "data-drop-state": state.drag?.target?.columnId === key ? state.drag.target.blocked ? "blocked" : "valid" : undefined,
        "data-drop-over": state.drag?.kind === "card" && state.drag.target?.columnId === key && kanbanProjection(state, key).over ? "" : undefined,
        style: state.columnDraft && !state.drag?.pointer
          ? css({ "--kanban-column-order": state.columnDraft.order.indexOf(key) }) : undefined,
      }),
      bind: (el, part) => part.api.bindColumn(el, part.key, part.props),
    }),
    "column-header": slot<PickedPart>({
      props: partValue,
      attrs: (_state, { key }) => ({ "data-column-id": key, tabindex: "-1" }),
    }),
    "column-title": slot<PickedPart, { text: string }>({
      props: partValue,
      state: (state, { key }) => ({ text: columnName(state, key) }),
      attrs: (_state, { id, key }) => ({ id: `${id}-title-${idPart(key)}` }),
    }),
    "column-count": slot<PickedPart, { text: string; count: number; projected: number; limit?: number; over: boolean }>({
      props: partValue,
      state: (state, { key }) => {
        const { count, projected, limit, over } = kanbanProjection(state, key)
        const visible = visibleKanbanCards(state, key).length
        const text = limit === undefined ? String(projected) : `${projected} / ${limit}`
        return { text: visible === count || projected !== count ? text : `${visible} of ${text}`, count, projected, limit, over }
      },
      attrs: (state, { key }) => {
        const { count, projected, limit, over, full } = kanbanProjection(state, key)
        return {
          dir: "ltr",
          "data-wip": over ? "over" : full ? "full" : undefined,
          "data-projected": projected > count ? "up" : projected < count ? "down" : undefined,
          "aria-label": `${countLabel(count)}${limit === undefined ? "" : `, limit ${limit}`}`,
        }
      },
    }),
    "column-reason": slot<PickedPart, { text: string }>({
      props: partValue,
      state: (state, { key }) => ({ text: projectionText(state, key) }),
      attrs: (state, { key }) => {
        const text = projectionText(state, key)
        const { blocked, over } = kanbanProjection(state, key)
        const tone = blocked ? "blocked" : over ? "over" : "notice"
        return { "aria-hidden": "true", "data-open": text ? "" : undefined, "data-tone": text ? tone : undefined }
      },
    }),
    "column-handle": slot<PickedPart>({
      props: partValue,
      role: "button",
      keys: moveKeys,
      focus: "tab-stop",
      press: () => {},
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-label": `Move column ${columnName(state, key)}`, "aria-describedby": `${id}-instructions`,
        "aria-disabled": !canEdit(state) || !state.allowColumnDrag || state.visibleCardIds ? "true" : undefined,
      }),
      on: {
        pointerdown: (event, { api, key }) => api.pointerDown(event, key, "column"),
        keydown: (event, { api, key }) => api.keyColumn(event, key),
      },
    }),
    "collapse-trigger": slot<PickedPart>({
      props: partValue,
      role: "button",
      keys: clickKeys,
      focus: "tab-stop",
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-label": `${state.collapsed.includes(key) ? "Expand" : "Collapse"} ${columnName(state, key)}`,
        "aria-expanded": String(!state.collapsed.includes(key)), "aria-controls": `${id}-body-${idPart(key)}`,
        disabled: state.disabled ? "" : undefined,
      }),
      press: ({ key, api, store }, event) => {
        api.setCollapsed(key, !store.get().collapsed.includes(key), event)
      },
      on: { keydown: (event, { api, key, store }) => onButtonKey(event, () => {
        api.setCollapsed(key, !store.get().collapsed.includes(key), event)
      }) },
    }),
    "column-body": slot<PickedPart>({
      props: partValue,
      attrs: (state, { id, key }) => ({
        id: `${id}-body-${idPart(key)}`,
        hidden: state.collapsed.includes(key) ? "" : undefined,
      }),
      bind: (el, { api, key }) => api.bindColumnBody(el, key),
    }),
    list: slot<PickedPart, { ids: string[]; window?: Window }>({
      props: partValue,
      role: "list",
      state: (state, { key }) => ({ ids: visibleKanbanCards(state, key), window: state.windowing ? state.windows[key] : undefined }),
      attrs: (state, { key }) => ({
        "aria-label": `${columnName(state, key)} cards`,
        "data-windowed": state.windowing && state.windows[key] ? "" : undefined,
        "data-drop-open": openSlot(state, key) ? "" : undefined,
        "data-drop-within": openSlot(state, key) && internalShift(state, key) ? "" : undefined,
        "data-drop-end": (() => {
          const target = openSlot(state, key)
          if (!target) return undefined
          const count = fullCount(state, key) - state.drag!.ids.filter(id => positions(state.value).get(id)?.columnId === key).length
          return target.index >= count ? "" : undefined
        })(),
        style: state.windowing && state.windows[key] ? css({ "--kanban-list-size": `${state.windows[key].size}px` }) : undefined,
      }),
    }),
    card: slot<PickedPart>({
      props: partValue,
      role: "listitem",
      present: (state, { key }) => has(state.value.cards, key),
      attrs: (state, { key }) => {
        const location = positions(state.value).get(key)
        const columnId = location?.columnId ?? ""
        const visible = visibleKanbanCards(state, columnId)
        const moving = state.drag?.kind === "card" && state.drag.ids.includes(key)
        const index = state.visibleCardIds ? visible.indexOf(key) : location?.index ?? 0
        const row = state.windowing ? state.windows[columnId]?.items.find(item => item.key === key) : undefined
        const target = state.drag?.target
        const skipped = target?.columnId === columnId
          ? state.drag!.ids.filter(id => {
              const from = positions(state.value).get(id)
              return from?.columnId === columnId && from.index < index
            }).length
          : 0
        const drag = state.drag
        const open = !moving && openSlot(state, columnId)
        const source = open && internalShift(state, columnId)
        // A single card aimed at another column leaves no hole behind: the cards under it close up.
        const away = drag?.kind === "card" && drag.ids.length === 1 && drag.target && drag.target.columnId !== columnId &&
          openSlot(state, drag.target.columnId) ? positions(state.value).get(drag.id) : undefined
        let shift: "forward" | "back" | undefined
        if (open && source) {
          if (index > source.index && index <= open.index) shift = "back"
          if (index >= open.index && index < source.index) shift = "forward"
        } else if (open && index - skipped >= open.index) shift = "forward"
        else if (!moving && away?.columnId === columnId && index > away.index) shift = "back"
        return {
          "data-card-id": key, "data-column-id": columnId, "data-selected": state.selected.includes(key) ? "" : undefined,
          "data-dragging": moving ? drag!.pointer ? "pointer" : "keyboard" : undefined,
          "data-drop-away": moving && away?.columnId === columnId ? "" : undefined,
          "data-drop-before": open && index - skipped === open.index ? "" : undefined,
          "data-drop-after": shift === "forward" ? "" : undefined,
          "data-drop-shift": shift,
          "aria-posinset": state.windowing ? String(index + 1) : undefined, "aria-setsize": state.windowing ? String(visible.length) : undefined,
          style: row ? css({ "--kanban-card-offset": `${row.start}px` }) : undefined,
        }
      },
      bind: (el, { key, api }) => api.bindCard(el, key),
      on: {
        // A short press still opens the card, and a swipe before the touch hold can scroll.
        pointerdown: (event, { api, key }) => {
          const target = event.target as Element | null
          if (!target?.closest || target.closest(noCardDrag)) return
          api.pointerDown(event, key, "card")
        },
      },
    }),
    "card-handle": slot<PickedPart>({
      props: partValue,
      role: "button",
      keys: moveKeys,
      focus: "roving",
      press: () => {},
      attrs: (state, { id, key }) => ({
        type: "button",
        "aria-label": `Move ${key} ${cardName(state, key)}`,
        "aria-describedby": `${id}-instructions`,
        "aria-disabled": state.disabled ? "true" : undefined,
        tabindex: !state.disabled && focusedCard(state, positions(state.value).get(key)?.columnId ?? "") === key ? "0" : "-1",
      }),
      on: {
        focus: (_event, { api, key }) => api.focusHandle(key),
        pointerdown: (event, { api, key }) => api.pointerDown(event, key, "card"),
        keydown: (event, { api, key }) => api.keyCard(event, key),
      },
    }),
    "card-title": slot<PickedPart, { text: string }>({
      props: partValue,
      state: (state, { key }) => ({ text: cardName(state, key) }),
    }),
    "card-cover": slot<{ value?: string }>({ props: partValue }),
    "card-meta": slot<{ value?: string }>({ props: partValue }),
    "card-select": slot<PickedPart>({
      props: partValue,
      role: "button",
      keys: clickKeys,
      focus: "roving",
      attrs: (state, { key }) => ({
        type: "button",
        "aria-label": `Select ${key} ${cardName(state, key)}`,
        "aria-pressed": String(state.selected.includes(key)),
        tabindex: !state.disabled && focusedCard(state, positions(state.value).get(key)?.columnId ?? "") === key ? "0" : "-1",
        disabled: state.disabled || !state.selectable ? "" : undefined,
      }),
      press: ({ key, api }, event) => api.selectCard(key, event),
      on: { keydown: (event, { api, key }) => onButtonKey(event, () => api.selectCard(key, event)) },
    }),
    actions: slot<{ value?: string }>({ props: partValue }),
    empty: slot({}),
    "add-trigger": slot<{ kind: "column" | "card"; value?: string; placement?: Editor["placement"] }>({
      props: { kind: "string", value: "string", placement: "value" },
      role: "button",
      keys: clickKeys,
      focus: "tab-stop",
      attrs: (state, { props }) => ({ type: "button", disabled: !canEdit(state) ? "" : undefined, "aria-label": props.kind === "column" ? "Add column" : `Add card to ${columnName(state, props.value ?? "")}` }),
      press: ({ api, props }) => api.edit(props.kind, props.value, undefined, props.placement),
      on: { keydown: (event, { api, props }) => onButtonKey(event, () => api.edit(props.kind, props.value, undefined, props.placement)) },
    }),
    editor: slot({
      on: {
        submit: (event, { api, el }) => {
          event.preventDefault()
          const title = el?.querySelector<HTMLInputElement>("[name=title]")
          if (title) api.submitEditor(title.value, event)
        },
      },
    }),
    "bulk-actions": slot({}),
    "column-picker": slot({}),
    "drop-indicator": slot<PickedPart>({
      props: partValue,
      attrs: (state, { key }) => {
        const target = state.drag?.target
        const active = target?.columnId === key && !target.blocked
        const count = fullCount(state, key) - (state.drag?.ids.filter(id => positions(state.value).get(id)?.columnId === key).length ?? 0)
        return { "aria-hidden": "true", "data-drop-end": active && target.index === count ? "" : undefined }
      },
    }),
    status: slot<{}, { text: string }>({
      state: (state) => ({ text: state.saveState.status === "rejected" ? state.saveState.message : state.message }),
      attrs: (state) => ({ "data-save-state": state.saveState.status }),
    }),
  }),
  agent: {
    closed: false,
    reveals: false,
    actions: ["moveCard", "moveCards", "moveColumn", "addCard", "renameCard", "addColumn", "renameColumn", "setCollapsed", "requestRemoveCard", "requestRemoveColumn"],
    items: (api) => api.items(),
  },
})
