"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown, Circle, CircleCheck, Ellipsis, GripVertical, ListFilter, PanelRightOpen, Play, Plus, Search, Square, SquareCheck, X } from "lucide-react"
import { createAgent } from "@ui-sdk/react/agent"

import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker,
  DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/ui/date-picker"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import {
  Kanban, KanbanActions, KanbanAddTrigger, KanbanBulkActions, KanbanCard, KanbanCardCover, KanbanCardHandle,
  KanbanCardMeta, KanbanCardSelect, KanbanCardTitle, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody,
  KanbanColumnCount, KanbanColumnHandle, KanbanColumnHeader, KanbanColumnPicker, KanbanColumnReason, KanbanColumnTitle, KanbanDropIndicator,
  KanbanEditor, KanbanEmpty, KanbanList, KanbanStatus, KanbanViewport, capacityReason, kanbanProjection, useKanban, useKanbanState,
  type KanbanChangeDetails, type KanbanOptions, type KanbanState, type KanbanValue, type SaveState,
} from "@/components/ui/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Textarea } from "@/components/ui/textarea"
import { Toolbar, ToolbarButton } from "@/components/ui/toolbar"

/* The lab and docs bundlers replace this development check. */
declare const process: { env: { NODE_ENV?: string } }

export const meta = { name: "Kanban", group: "Workspace" }

/* Synthetic Replay starts the local board story. Real input can stop it at any beat. */
export const play = [
  { click: '[data-kanban-replay]', wait: 14200 },
]

export const controls = {
  density: { type: "select", label: "Density", options: ["comfortable", "compact"], default: "comfortable", group: "Layout" },
  columnWidth: { type: "slider", label: "Column width", min: 224, max: 400, step: 8, default: 288, unit: "px", group: "Layout" },
  columnGap: { type: "slider", label: "Column gap", min: 0, max: 28, step: 1, default: 12, unit: "px", group: "Layout" },
  radius: { type: "slider", label: "Corners", min: 0, max: 24, step: 1, default: 14, unit: "px", group: "Layout" },
  counts: { type: "switch", label: "Counts", default: true, group: "Layout" },
  metadata: { type: "switch", label: "Card metadata", default: true, group: "Layout" },
  covers: { type: "switch", label: "Covers", default: false, group: "Layout" },
  cardChrome: { type: "select", label: "Card controls", options: ["on intent", "always"], default: "on intent", group: "Layout" },
  placeholder: { type: "color", label: "Drop placeholder", default: "", group: "Colours" },
  columnFace: { type: "color", label: "Column surface", default: "", group: "Colours" },
  cardFace: { type: "color", label: "Card surface", default: "", group: "Colours" },
  cardInk: { type: "color", label: "Card text", default: "", group: "Colours" },
  dropAccent: { type: "color", label: "Drop accent", default: "", group: "Colours" },
  limitInk: { type: "color", label: "Capacity", default: "", group: "Colours" },
  allowCardDrag: { type: "switch", label: "Card drag", default: true, group: "Behaviour" },
  allowColumnDrag: { type: "switch", label: "Column drag", default: true, group: "Behaviour" },
  selectable: { type: "switch", label: "Multi-select", default: true, group: "Behaviour" },
  readOnly: { type: "switch", label: "Read only", default: false, group: "Behaviour" },
  wipMode: { type: "select", label: "Capacity policy", options: ["hard", "warn"], default: "hard", group: "Behaviour" },
  progressLimit: { type: "slider", label: "In progress limit", min: 0, max: 8, step: 1, default: 3, group: "Behaviour" },
} as const

type Fixture = "release" | "triage" | "save" | "details" | "large" | "fulfilment"
type Density = (typeof controls.density.options)[number]
type WipMode = (typeof controls.wipMode.options)[number]
type CardChrome = (typeof controls.cardChrome.options)[number]
type Glyph = typeof Circle

const checkout = [
  ["ready", "Ready", [
    ["CHK-188", "Show delivery estimate before payment", "Delivery", "AG", "2026-12-08"],
    ["CHK-192", "Add company name to receipts", "Receipts", "JL", "2026-12-09"],
    ["CHK-196", "Clarify which items ship separately", "Delivery", "MR"],
    ["CHK-201", "Restore a saved cart on sign-in", "Cart", "SN"],
  ]],
  ["progress", "In progress", [
    ["CHK-171", "Keep shipping details after a payment retry", "Payments", "MR", "2026-12-04"],
    ["CHK-176", "Add VAT details to business receipts", "Receipts", "JL", "2026-12-05"],
    ["CHK-183", "Update address validation for apartments", "Delivery", "AG", "2026-12-05"],
  ]],
  ["review", "Review", [
    ["CHK-163", "Confirm regional tax totals", "Taxes", "SN", "2026-12-04"],
    ["CHK-167", "Check refunds on split payments", "Payments", "MR"],
  ]],
  ["shipped", "Shipped", []],
] as const

const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
const metadataById: Record<string, { label: string; owner: string; date?: string }> = {}
const releaseValue: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
for (const [id, title, cards] of checkout) {
  releaseValue.columnOrder.push(id)
  releaseValue.columns[id] = { id, title, wipLimit: id === "progress" || id === "review" ? 3 : undefined }
  releaseValue.cardOrder[id] = cards.map(([id, title, label, owner, date]) => {
    releaseValue.cards[id] = { id, title }
    metadataById[id] = { label, owner, date }
    return id
  })
}

const fulfilmentValue: KanbanValue = {
  columnOrder: ["packing", "shipped"],
  columns: { packing: { id: "packing", title: "Packing" }, shipped: { id: "shipped", title: "Shipped" } },
  cards: { "ORD-1042": { id: "ORD-1042", title: "Replacement filter" }, "ORD-1043": { id: "ORD-1043", title: "Ceramic pour-over set" } },
  cardOrder: { packing: ["ORD-1042", "ORD-1043"], shipped: [] },
}

/* 5,000 orders across ten stages, busiest at the start of the line. Seeded, so every render and
   every framework shows the same board. */
const largeStages: [string, number][] = [
  ["Received", 1240], ["Payment check", 860], ["Picking", 640], ["Packing", 520], ["Quality check", 430],
  ["Labelled", 380], ["Awaiting pickup", 300], ["In transit", 260], ["Out for delivery", 210], ["Delivered", 160],
]
const largeItems = [
  "Pour-over kettle", "Linen apron", "Stoneware mugs, set of 4", "Walnut cutting board", "Glass carafe", "Wool throw",
  "Ceramic planter", "Brass desk lamp", "Cotton tote", "Enamel saucepan", "Bamboo steamer", "Copper measuring cups",
  "Oak serving tray", "Felt slippers", "Cast-iron skillet", "Hand-thrown bowl",
]
const largeCities = ["Lisbon", "Oslo", "Austin", "Kyoto", "Melbourne", "Toronto", "Porto", "Dublin", "Seoul", "Lyon", "Denver", "Cape Town", "Ghent", "Malmö"]
const largeLabels = ["Delivery", "Payments", "Cart", "Receipts", "Taxes"]
const largeOwners = Object.keys(owners)
const largeHash = (n: number) => { let x = (n ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0; return (x ^ (x >>> 13)) >>> 0 }

export function largeValue(): KanbanValue {
  const value: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
  let order = 1000
  largeStages.forEach(([title, count], lane) => {
    const columnId = `stage-${lane + 1}`
    value.columnOrder.push(columnId)
    value.columns[columnId] = { id: columnId, title }
    value.cardOrder[columnId] = Array.from({ length: count }, () => {
      const n = order++
      const id = `ORD-${n}`
      const h = largeHash(n)
      value.cards[id] = { id, title: `${largeItems[h % largeItems.length]} to ${largeCities[(h >>> 5) % largeCities.length]}` }
      const day = 1 + ((h >>> 9) % 14)
      metadataById[id] = {
        label: largeLabels[(h >>> 13) % largeLabels.length],
        owner: largeOwners[(h >>> 17) % largeOwners.length],
        date: (h >>> 21) % 3 ? `2026-12-${String(day).padStart(2, "0")}` : undefined,
      }
      return id
    })
  })
  return value
}

/* Jumps to any of the 5,000 orders: the column scrolls the card into view, focuses it, and the
   card flashes once so the eye lands on it. */
function FindOrder() {
  const board = useKanban()
  const known = useKanbanState((s) => s.value.cards)
  const [missing, setMissing] = React.useState("")
  return (
    <form data-kanban-find className="flex items-center gap-2" onSubmit={(event) => {
      event.preventDefault()
      const form = event.currentTarget
      const raw = String(new FormData(form).get("card") ?? "").trim().toUpperCase()
      const id = /^\d+$/.test(raw) ? `ORD-${raw}` : raw
      if (!known[id]) { setMissing(raw); return }
      setMissing("")
      board.focusCard(id)
      const root = form.closest("[data-slot=kanban]")
      let tries = 0
      const flash = () => {
        const card = root?.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id="${id}"]`)
        if (!card) { if (++tries < 20) requestAnimationFrame(flash); return }
        card.removeAttribute("data-kanban-found")
        void card.offsetWidth
        card.setAttribute("data-kanban-found", "")
        card.addEventListener("animationend", () => card.removeAttribute("data-kanban-found"), { once: true })
      }
      requestAnimationFrame(flash)
    }}>
      <InputGroup data-invalid={missing ? "" : undefined} className="w-44">
        <InputGroupAddon><Icon icon={Search} /></InputGroupAddon>
        <InputGroupInput name="card" aria-label="Go to order" aria-invalid={missing ? true : undefined} placeholder="Go to ORD-1499"
          autoComplete="off" spellCheck={false} onChange={() => missing && setMissing("")} />
      </InputGroup>
      <span role="status" className="sr-only">{missing ? `No order ${missing}` : ""}</span>
    </form>
  )
}

function getFixture(fixture?: Fixture): Fixture {
  if (fixture || typeof window === "undefined") return fixture ?? "release"
  const value = new URLSearchParams(window.location.search).get("fixture")
  switch (value) {
    case "triage": case "save": case "details": case "large": case "fulfilment": return value
    default: return "release"
  }
}

function Icon({ icon: Glyph }: { icon: Glyph }) {
  return <Glyph aria-hidden="true" width={16} height={16} strokeWidth={1.5} />
}

function ColumnIcon({ id }: { id: string }) {
  if (id === "shipped") return <Icon icon={CircleCheck} />
  if (id !== "progress" && id !== "review") return <Icon icon={Circle} />
  return (
    <svg aria-hidden="true" width={16} height={16} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d={id === "progress" ? "M12 12V4a8 8 0 0 1 8 8Z" : "M12 12V4a8 8 0 1 1-8 8Z"} fill="currentColor" />
    </svg>
  )
}

const ghost = "bg-none! shadow-none! hover:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]! hover:text-foreground data-open:bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]! data-open:text-foreground"
const smallKey = `h-7 w-7 shrink-0 px-0 text-muted-foreground ${ghost}`
const headerGhost = `text-muted-foreground ${ghost}`
const panel = "grid gap-4"
const row = "flex min-w-0 items-center gap-2"

function ReleaseCover() {
  return (
    <div role="img" aria-label="Payment retry preview: your shipping address is saved" className="grid gap-2 bg-muted p-3 text-xs">
      <span className="font-medium">Payment retry</span>
      <span className="flex items-center gap-1.5 text-muted-foreground"><Icon icon={CircleCheck} />Shipping address saved</span>
    </div>
  )
}

const sameFields = (a: readonly unknown[], b: readonly unknown[]) => a.every((field, i) => Object.is(field, b[i]))
const writable = (state: KanbanState) => !state.readOnly && !state.disabled && state.saveState.status !== "saving"

function LabelDot({ label }: { label: string }) {
  return <span data-kanban-label-dot={label.toLowerCase()} aria-hidden="true" />
}

const avatarHues = [263, 185, 228, 310, 28, 150, 63, 350]
function assigneeHue(name: string) {
  let hash = 2166136261
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619)
  return avatarHues[(hash >>> 0) % avatarHues.length]
}

function CardMeta({ id, detail }: { id: string; detail?: Detail }) {
  const metadata = metadataById[id]
  const label = detail?.label ?? metadata?.label
  const due = detail?.due ?? metadata?.date
  const owner = metadata && owners[metadata.owner]
  if (!label && !due && !metadata) return null
  return (
    <KanbanCardMeta value={id} className="flex min-w-0 items-center gap-2">
      {label && <span data-kanban-card-label className="flex min-w-0 items-center gap-1.5" aria-label={label}><LabelDot label={label} /><span className="truncate">{label}</span></span>}
      {due && <span data-kanban-due data-overdue={due < checkoutToday ? "" : undefined} className="flex items-center gap-1 whitespace-nowrap"><Icon icon={CalendarDays} />{shortDate.format(new Date(due))}</span>}
      {owner && <Avatar data-kanban-assignee size="sm" role="img" aria-label={owner} style={{ "--kanban-avatar-hue": assigneeHue(owner) } as React.CSSProperties}><AvatarFallback>{metadata.owner}</AvatarFallback></Avatar>}
    </KanbanCardMeta>
  )
}

function Choice({ name, value, items, onChange, disabled, valueLabel, virtualFocus }: {
  name: string
  value: string
  items: { id: string; title: string; disabled?: boolean; label?: string }[]
  onChange: (value: string) => void
  disabled?: boolean
  valueLabel?: React.ReactNode
  virtualFocus?: boolean
}) {
  return (
    <Select disabled={disabled} value={value} virtualFocus={virtualFocus} items={items.map(({ id, title, disabled }) => ({ value: id, label: title, disabled }))}
      onValueChange={(next) => next !== null && onChange(next)}>
      <SelectTrigger aria-label={name} className="w-full min-w-0">
        <SelectValue render={valueLabel === undefined ? undefined : (props) => <span {...props}>{valueLabel}</span>} />
      </SelectTrigger>
      <SelectContent>
        {items.map(({ id, title, disabled, label }) => (
          <SelectItem key={id} value={id} disabled={disabled}>
            {label && <LabelDot label={label} />}
            <SelectItemText>{title}</SelectItemText>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function InlineEditor({ repeat = false }: { repeat?: boolean }) {
  const board = useKanban()
  const [editor, title] = useKanbanState((s) => [s.editor, s.editor?.cardId
    ? s.value.cards[s.editor.cardId]?.title
    : s.editor?.columnId && s.editor.kind === "column" ? s.value.columns[s.editor.columnId]?.title : ""] as const, sameFields)
  const field = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null)
  const composing = React.useRef(false)
  React.useEffect(() => {
    field.current?.focus()
    field.current?.select()
    field.current?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [])
  if (!editor) return null
  const label = editor.kind === "card" ? "Card title" : "Column title"
  const quick = editor.kind === "card" && !editor.cardId
  const setField = (node: HTMLInputElement | HTMLTextAreaElement | null) => { field.current = node }
  return (
    <KanbanEditor data-kanban-composer={quick ? "" : undefined}
      onSubmit={(event) => {
        event.preventDefault()
        const input = field.current
        if (!input || composing.current) return
        if (board.submitEditor(input.value, event.nativeEvent, quick && repeat) && quick && repeat) {
          input.value = ""
          input.focus()
        }
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || composing.current) {
          if (event.key === "Enter") event.preventDefault()
          return
        }
        if (event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          board.closeEditor()
        }
        if (quick && event.key === "Enter" && !event.shiftKey) {
          event.preventDefault()
          event.currentTarget.requestSubmit()
        }
      }}
    >
      <Field invalid={Boolean(editor.error)}>
        <FieldLabel className="sr-only">{label}</FieldLabel>
        <FieldControl
          render={quick ? <Textarea ref={setField} rows={1} className="min-h-0 max-h-[3lh] resize-none border-0 bg-transparent p-0 shadow-none! outline-none! [field-sizing:content]" /> : <Input ref={setField} />}
          defaultValue={title ?? ""} placeholder={quick ? "What needs doing?" : label}
          onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }}
        />
        {editor.error && <FieldError match>{editor.error}</FieldError>}
      </Field>
      {quick ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span data-kanban-key-hint className="flex flex-wrap items-center gap-1 text-[length:var(--kanban-id-size,.71875rem)] text-muted-foreground"><Kbd>Enter</Kbd> add <Kbd>Esc</Kbd> cancel</span>
          <div className="ms-auto flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" onClick={() => board.closeEditor()}><Icon icon={X} /></Button>
            <Button variant="primary" type="submit" size="sm">Add</Button>
          </div>
        </div>
      ) : <div className={row}>
        <Button variant="primary" type="submit" size="sm">Save</Button>
        <Button variant="ghost" type="button" size="sm" onClick={() => board.closeEditor()}>Cancel</Button>
      </div>}
    </KanbanEditor>
  )
}

function RemoveDialog() {
  const board = useKanban()
  const [removal, title] = useKanbanState((s) => [s.removal, s.removal && (s.removal.kind === "card"
    ? s.value.cards[s.removal.id]?.title : s.value.columns[s.removal.id]?.title)] as const, sameFields)
  const kind = removal?.kind ?? "card"
  const id = removal?.id ?? ""
  return (
    <AlertDialog open={Boolean(removal)} onOpenChange={(open) => { if (!open) board.closeRemoval() }}>
      <AlertDialogContent>
        <AlertDialogTitle>Remove {kind === "card" ? id : title ?? id}?</AlertDialogTitle>
        <AlertDialogDescription>{title ?? id} will be removed from this board.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <Button variant="destructive" aria-label={`Confirm remove ${id}`} data-agent-confirm={`Removes ${id} from the board`} onClick={(event) => board.confirmRemoval(event.nativeEvent)}>Remove {kind}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

type MovePosition = "top" | "bottom" | "after"

function destinationOptions(value: KanbanValue, ids: string[], mode: WipMode, omit?: string) {
  return value.columnOrder.filter((id) => id !== omit).map((id) => {
    const column = value.columns[id]
    const order = value.cardOrder[id]
    const count = order.length
    const limit = column.wipLimit
    const arriving = ids.filter(card => !order.includes(card)).length
    const projected = count + arriving
    const disabled = Boolean(capacityReason(value, id, arriving, mode))
    const tally = limit === undefined ? count : `${count} / ${limit}`
    return { id, title: `${column.title} · ${tally}${disabled ? " · Full" : ""}`, disabled, projected, limit }
  })
}

function MoveDialog({ ids, close }: { ids: string[]; close: () => void }) {
  const board = useKanban()
  const [value, visibleCardIds, wipMode, message] = useKanbanState(
    (s) => [s.value, s.visibleCardIds, s.wipMode, s.message] as const, sameFields)
  const origin = value.columnOrder.find((id) => value.cardOrder[id].includes(ids[0]))
  const options = destinationOptions(value, ids, wipMode, visibleCardIds ? origin : undefined)
  const [column, setColumn] = React.useState(() => options.find((option) => option.id === origin && !option.disabled)?.id ??
    options.find((option) => !option.disabled)?.id ?? "")
  const [position, setPosition] = React.useState<MovePosition>("bottom")
  const [anchor, setAnchor] = React.useState("")
  const [denied, setDenied] = React.useState(false)
  const targetIds = (value.cardOrder[column] ?? []).filter((id) => !ids.includes(id))
  const targetCard = targetIds.includes(anchor) ? anchor : targetIds[0]
  const index = position === "top" ? 0 : position === "after" && targetCard ? targetIds.indexOf(targetCard) + 1 : undefined
  const current = options.find((option) => option.id === column)
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogContent finalFocus="none" data-kanban-move-dialog>
        <DialogTitle>{ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards`}</DialogTitle>
        <DialogDescription>Choose where the work goes next.</DialogDescription>
        <div className={panel}>
          <Choice name="Destination" value={column} items={options} onChange={(id) => { setDenied(false); setColumn(id) }} />
          {!visibleCardIds && <SegmentedControl aria-label="Position" value={position} onValueChange={(next) => { if (next) setPosition(next as MovePosition) }}>
            <SegmentedControlItem value="top">Top</SegmentedControlItem>
            <SegmentedControlItem value="bottom">Bottom</SegmentedControlItem>
            <SegmentedControlItem value="after" disabled={!targetIds.length}>After card</SegmentedControlItem>
          </SegmentedControl>}
          {!visibleCardIds && position === "after" && targetCard && <Choice name="After card" value={targetCard}
            items={targetIds.map((id) => ({ id, title: `${id} · ${value.cards[id].title}` }))} onChange={setAnchor} />}
          {current && <p data-kanban-move-projection data-over={current.limit !== undefined && current.projected > current.limit ? "" : undefined} className="text-xs text-muted-foreground">
            {current.disabled ? "Destination is full." : `${current.projected}${current.limit === undefined ? "" : ` / ${current.limit}`} cards after move`}
          </p>}
          {denied && <p role="alert" className="text-xs text-destructive">{message}</p>}
        </div>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" disabled={!current || current.disabled} onClick={(event) => {
            if (board.moveCards(ids, column, visibleCardIds ? undefined : index, event.nativeEvent)) close()
            else setDenied(true)
          }}>Move</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type MoveRequest = string[]
type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }
const labelNames = ["Cart", "Delivery", "Payments", "Receipts", "Taxes"]
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
const checkoutToday = "2026-12-05"
const detailFor = (id: string): Detail => ({
  label: metadataById[id]?.label ?? "", due: metadataById[id]?.date ?? "", attachment: "", checked: false, comments: [],
})

function DetailsDialog({ id, detail, onChange, close }: { id: string; detail: Detail; onChange: (detail: Detail) => void; close: () => void }) {
  const board = useKanban()
  const [value, locked, wipMode, visible, message] = useKanbanState(
    (s) => [s.value, !writable(s), s.wipMode, s.visibleCardIds, s.message] as const, sameFields)
  const origin = value.columnOrder.find((key) => value.cardOrder[key].includes(id)) ?? ""
  const [status, setStatus] = React.useState(origin)
  const [comment, setComment] = React.useState("")
  const [draft, setDraft] = React.useState(detail)
  const [denied, setDenied] = React.useState(false)
  const source = metadataById[id]
  const destinations = destinationOptions(value, [id], wipMode)
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogContent data-kanban-details className="@container max-h-[min(700px,90dvh)] overflow-y-auto">
        <DialogTitle>{value.cards[id]?.title}</DialogTitle>
        <DialogDescription>{id}{source ? ` · ${owners[source.owner]}` : ""}</DialogDescription>
        <div className="grid gap-5 text-sm @min-[540px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-label="Card activity" className="grid content-start gap-3">
            {id === "CHK-171" && <><ReleaseCover /><p className="text-muted-foreground">Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p></>}
            <h3 className="font-medium">Activity</h3>
            <p className="text-muted-foreground">Added to the checkout board.</p>
            {draft.comments.map((text, index) => <p className="rounded-md bg-muted px-3 py-2" key={index}>{text}</p>)}
            {!locked && <form className="grid gap-2" onSubmit={(event) => {
              event.preventDefault()
              const text = comment.trim()
              if (!text) return
              setDraft({ ...draft, comments: [...draft.comments, text] })
              setComment("")
            }}>
              <Textarea aria-label="Comment" placeholder="Write a comment…" rows={2} value={comment} onChange={(event) => setComment(event.currentTarget.value)} />
              <Button className="justify-self-end" type="submit" size="sm" disabled={!comment.trim()}>Comment</Button>
            </form>}
          </section>
          <section aria-label="Card properties" className="grid min-w-0 content-start gap-3 @min-[540px]:border-s @min-[540px]:border-border @min-[540px]:ps-5">
            <div className="grid gap-1.5"><span className="text-xs text-muted-foreground">Status</span>
              <Choice name="Status" value={status} disabled={locked} items={destinations.map((option) => ({
                ...option, title: option.disabled ? `${value.columns[option.id].title} · Full` : value.columns[option.id].title,
              }))} onChange={(next) => { setStatus(next); setDenied(false) }} />
            </div>
            <div className="grid gap-1.5"><span className="text-xs text-muted-foreground">Label</span>
              <Choice name="Label" value={draft.label || "none"} disabled={locked}
                items={[{ id: "none", title: "No label" }, ...labelNames.map((label) => ({ id: label, title: label, label }))]}
                onChange={(label) => setDraft({ ...draft, label: label === "none" ? "" : label })} />
            </div>
            <div className="grid gap-1.5"><span className="text-xs text-muted-foreground">Due date</span>
              <DatePicker disabled={locked} value={draft.due || null} today={checkoutToday}
                onValueChange={(next) => setDraft({ ...draft, due: typeof next === "string" ? next : "" })}>
                <DatePickerField className="w-full"><DatePickerInput aria-label="Due date" /><DatePickerTrigger /></DatePickerField>
                <DatePickerContent>
                  <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
                  <CalendarGrid />
                </DatePickerContent>
              </DatePicker>
            </div>
            <Field><FieldLabel>Attachment reference</FieldLabel><FieldControl render={<Input />} disabled={locked} value={draft.attachment} placeholder="URL or file name" onChange={(event) => setDraft({ ...draft, attachment: event.currentTarget.value })} /></Field>
            {id === "CHK-171" && <label className={row}><Checkbox aria-label="QA payment retry verified" disabled={locked} checked={draft.checked} onCheckedChange={(checked) => setDraft({ ...draft, checked: checked === true })} /> QA payment retry verified</label>}
            {denied && <p role="alert" className="text-xs text-destructive">{message}</p>}
          </section>
        </div>
        <DialogFooter>
          <DialogClose data-kanban-play-close>{locked ? "Close" : "Cancel"}</DialogClose>
          {!locked && <Button variant="primary" onClick={(event) => {
            if (status !== origin && !board.moveCards([id], status, undefined, event.nativeEvent)) {
              setDenied(true)
              return
            }
            if (status !== origin && visible) board.showColumn(status)
            onChange(draft)
            close()
          }}>Save details</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function LimitDialog({ id, close }: { id: string; close: () => void }) {
  const board = useKanban()
  const [column, message] = useKanbanState((s) => [s.value.columns[id], s.message] as const, sameFields)
  const [input, setInput] = React.useState(column?.wipLimit?.toString() ?? "")
  const [denied, setDenied] = React.useState(false)
  const valid = !input.trim() || /^\d+$/.test(input.trim()) && Number.isSafeInteger(Number(input))
  if (!column) return null
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogContent>
        <DialogTitle>Limit for {column.title}</DialogTitle>
        <DialogDescription>Leave the limit blank to allow any number of cards.</DialogDescription>
        <form className="grid gap-3" onSubmit={(event) => {
          event.preventDefault()
          if (!valid) return
          if (board.setColumnLimit(id, input.trim() ? Number(input) : undefined, event.nativeEvent)) close()
          else setDenied(true)
        }}>
          <Input inputMode="numeric" aria-label="Card limit" value={input} onChange={(event) => { setInput(event.currentTarget.value); setDenied(false) }} />
          {!valid && <p className="text-xs text-destructive">Enter zero or a positive whole number.</p>}
          {denied && <p role="alert" className="text-xs text-destructive">{message}</p>}
          <DialogFooter><DialogClose>Cancel</DialogClose><Button type="submit" variant="primary" disabled={!valid}>Save limit</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ColumnActions({ id, order, setLimit }: { id: string; order: string[]; setLimit: (id: string) => void }) {
  const board = useKanban()
  const [column, collapsed, empty, editable] = useKanbanState(
    (s) => [s.value.columns[id], s.collapsed.includes(id), s.value.cardOrder[id]?.length === 0, writable(s)] as const, sameFields)
  const index = order.indexOf(id)
  return (
    <Menu presentation="popover">
      <MenuTrigger aria-label={`Actions for ${column.title}`} render={<Button variant="ghost" size="icon-sm" className={ghost} />}><Icon icon={Ellipsis} /></MenuTrigger>
      <MenuContent className="min-w-40" align="end">
        {editable && <MenuItem value="rename" onSelect={() => board.edit("column", id)}>Rename column</MenuItem>}
        <MenuItem value="collapse" onSelect={(event) => { board.setCollapsed(id, !collapsed, event) }}>{collapsed ? "Expand column" : "Collapse column"}</MenuItem>
        {editable && <>
          <MenuItem value="earlier" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, index - 1, event) }}>Move earlier</MenuItem>
          <MenuItem value="later" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, index + 1, event) }}>Move later</MenuItem>
          <MenuItem value="first" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, 0, event) }}>Move first</MenuItem>
          <MenuItem value="last" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, order.length - 1, event) }}>Move last</MenuItem>
          <MenuItem value="limit" onSelect={() => setLimit(id)}>Set limit</MenuItem>
          <MenuItem value="remove" destructive disabled={!empty} onSelect={() => { board.requestRemoveColumn(id) }}>Remove column</MenuItem>
        </>}
      </MenuContent>
    </Menu>
  )
}

const Ticket = React.memo(function Ticket({ id, column, metadata, covers, detail, openDetails, openMove }: {
  id: string
  column: string
  metadata: boolean
  covers: boolean
  detail?: Detail
  openDetails: (id: string) => void
  openMove: (ids: MoveRequest) => void
}) {
  const board = useKanban()
  const [title, selected, editing, editable, selectable, canDrag, disabled] = useKanbanState(
    (s) => [s.value.cards[id]?.title, s.selected.includes(id), s.editor?.cardId === id, writable(s), s.selectable,
      s.allowCardDrag, s.disabled] as const, sameFields)
  if (title === undefined) return null
  return (
    <KanbanCard value={id} data-kanban-ticket onClick={(event) => {
      const target = event.target as Element
      if (!disabled && !editing && !target.closest("button,a,input,textarea,[role=menuitem],[data-kanban-no-drag]")) openDetails(id)
    }}>
      {selectable && !disabled && <KanbanCardSelect data-kanban-chrome value={id}><Icon icon={selected ? SquareCheck : Square} /></KanbanCardSelect>}
      <span data-kanban-id>{id}</span>
      <KanbanActions data-kanban-chrome data-kanban-card-actions className="flex items-center">
        {canDrag && !disabled && <KanbanCardHandle value={id}><Icon icon={GripVertical} /></KanbanCardHandle>}
        <Menu>
          <MenuTrigger aria-label={`Actions for ${id}`} disabled={disabled} render={<Button variant="ghost" size="icon-sm" className={ghost} />}><Icon icon={Ellipsis} /></MenuTrigger>
          <MenuContent className="min-w-36" align="end">
            <MenuItem value="details" onSelect={() => openDetails(id)}>Open details</MenuItem>
            {selectable && <MenuItem value="select" onSelect={(event) => board.selectCard(id, event)}>{selected ? "Deselect" : "Select"}</MenuItem>}
            {editable && <>
              <MenuItem value="move" onSelect={() => openMove([id])}>Move to…</MenuItem>
              <MenuItem value="edit" onSelect={() => board.edit("card", column, id)}>Edit title</MenuItem>
              <MenuItem value="remove" destructive onSelect={() => { board.requestRemoveCard(id) }}>Remove card</MenuItem>
            </>}
          </MenuContent>
        </Menu>
      </KanbanActions>
      {covers && id === "CHK-171" && <KanbanCardCover value={id}><ReleaseCover /></KanbanCardCover>}
      {editing ? <InlineEditor /> : (
        <KanbanCardTitle value={id}>
          <button type="button" data-kanban-detail={id} disabled={disabled} onClick={() => openDetails(id)}>{title}</button>
        </KanbanCardTitle>
      )}
      {metadata && <CardMeta id={id} detail={detail} />}
    </KanbanCard>
  )
})

const Column = React.memo(function Column({ id, counts, metadata, covers, details, openDetails, openMove, setLimit }: {
  id: string
  counts: boolean
  metadata: boolean
  covers: boolean
  details: Record<string, Detail>
  openDetails: (id: string) => void
  openMove: (ids: MoveRequest) => void
  setLimit: (id: string) => void
}) {
  const [column, order, ids, visibleCardIds, windowed, editor, folded, editable, canDrag, disabled, large, keepComposer] = useKanbanState(
    (s) => [s.value.columns[id], s.value.columnOrder, s.value.cardOrder[id], s.visibleCardIds,
      s.windowing ? s.windows[id] : undefined, s.editor?.columnId === id ? s.editor : null, s.collapsed.includes(id),
      writable(s), s.allowColumnDrag, s.disabled, Boolean(s.windowing), s.revision === undefined] as const, sameFields)
  if (!column || !ids) return null
  const visible = visibleCardIds ? ids.filter((cardId) => visibleCardIds.includes(cardId)) : ids
  const addingCard = editor?.kind === "card" && !editor.cardId
  const topComposer = addingCard && editor.placement === "top"
  return (
    <KanbanColumn value={id}>
      <KanbanColumnHeader value={id}>
        <span data-kanban-status-icon data-shipped={id === "shipped" ? "" : undefined} data-kanban-header-extra>
          <ColumnIcon id={id} />
        </span>
        <KanbanColumnTitle value={id}>{column.title}</KanbanColumnTitle>
        {counts && <KanbanColumnCount value={id} />}
        <KanbanActions data-kanban-header-actions className="ms-auto flex shrink-0 items-center">
          {folded ? <KanbanCollapseTrigger value={id}><Icon icon={PanelRightOpen} /></KanbanCollapseTrigger> : !disabled && <>
            {editable && canDrag && <KanbanColumnHandle data-kanban-intent value={id}><Icon icon={GripVertical} /></KanbanColumnHandle>}
            {editable && <KanbanAddTrigger data-kanban-intent placement="top" kind="card" value={id}><Icon icon={Plus} /></KanbanAddTrigger>}
            <span data-kanban-intent><ColumnActions id={id} order={order} setLimit={setLimit} /></span>
          </>}
        </KanbanActions>
      </KanbanColumnHeader>
      <KanbanColumnReason value={id} />
      {editor?.kind === "column" && <InlineEditor />}
      <KanbanColumnBody value={id} className={!large ? "max-h-[var(--kanban-demo-list-height,33rem)]" : undefined}>
        {!folded && <>
          {topComposer && <InlineEditor repeat={keepComposer} />}
          <KanbanList value={id}>
            {(windowed ? windowed.items.map((item) => item.key) : visible).map((cardId) => (
              <Ticket key={cardId} id={cardId} column={id} metadata={metadata} covers={covers} detail={details[cardId]} openDetails={openDetails} openMove={openMove} />
            ))}
          </KanbanList>
          {!visible.length && !addingCard && <KanbanEmpty>{visibleCardIds ? "No matching cards" : id === "shipped" ? "Nothing shipped yet" : "No cards yet"}</KanbanEmpty>}
          {addingCard && !topComposer && <InlineEditor repeat={keepComposer} />}
          {!addingCard && editable && <KanbanAddTrigger data-kanban-foot-add kind="card" value={id}><Icon icon={Plus} />Add card</KanbanAddTrigger>}
        </>}
      </KanbanColumnBody>
      <KanbanDropIndicator value={id} />
    </KanbanColumn>
  )
})

function ColumnPicker({ counts }: { counts: boolean }) {
  const board = useKanban()
  const [value, activeColumn, drag, wipMode] = useKanbanState((s) => [s.value, s.activeColumn, s.drag, s.wipMode] as const, sameFields)
  const order = value.columnOrder
  const index = Math.max(0, order.indexOf(activeColumn))
  const aim = drag?.kind === "card" && !drag.pointer ? drag.target : null
  const target = aim?.columnId !== order[index] ? aim : null
  if (!order.length) return null
  const active = value.columns[order[index]]
  return (
    <>
      <KanbanColumnPicker aria-label="Board columns">
        <Choice name="Column" virtualFocus value={active.id} valueLabel={counts ? <span className="flex min-w-0 items-center gap-1"><span className="truncate">{active.title}</span><span aria-hidden="true">·</span><KanbanColumnCount data-kanban-picker-count value={active.id} className="shrink-0" /></span> : undefined} items={order.map((id) => {
          const column = value.columns[id]
          const { projected, limit } = kanbanProjection({ value, drag, wipMode }, id)
          return { id, title: counts ? `${column.title} · ${projected}${limit === undefined ? "" : ` / ${limit}`}` : column.title }
        })} onChange={(id) => board.showColumn(id)} />
        <span dir="ltr" className="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{index + 1} / {order.length}</span>
        <Button variant="ghost" className={smallKey} aria-label="Previous column" disabled={index === 0} onClick={() => board.showColumn(order[index - 1])}><span className="rtl:rotate-180"><Icon icon={ArrowLeft} /></span></Button>
        <Button variant="ghost" className={smallKey} aria-label="Next column" disabled={index === order.length - 1} onClick={() => board.showColumn(order[index + 1])}><span className="rtl:rotate-180"><Icon icon={ArrowRight} /></span></Button>
      </KanbanColumnPicker>
      {target && <div data-kanban-mobile-aim aria-hidden="true" className="text-xs text-muted-foreground">
        <span className="font-medium">{value.columns[target.columnId].title}</span>
        <KanbanColumnCount value={target.columnId} />
        <KanbanColumnReason value={target.columnId} />
      </div>}
    </>
  )
}

function BulkActions({ selected, value, mode, editable, filtered }: {
  selected: string[]; value: KanbanValue; mode: WipMode; editable: boolean; filtered: boolean
}) {
  const board = useKanban()
  return (
    <KanbanBulkActions>
      <Toolbar className="pointer-events-auto min-h-9 rounded-full px-1" aria-label="Selection actions">
        <span className="px-2 text-xs font-medium whitespace-nowrap">{selected.length} selected</span>
        <Menu>
          <MenuTrigger disabled={!editable} render={<ToolbarButton className="rounded-full" />}>Move to <Icon icon={ChevronDown} /></MenuTrigger>
          <MenuContent align="center" side="top" className="min-w-44">
            {destinationOptions(value, selected, mode).map((option) => (
              <MenuItem key={option.id} value={option.id} disabled={option.disabled || filtered && selected.some(id => value.cardOrder[option.id].includes(id))}
                onSelect={(event) => { board.moveCards(selected, option.id, undefined, event) }}>
                {option.title}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <ToolbarButton className="rounded-full" aria-label="Clear selection" onClick={(event) => board.clearSelection(event.nativeEvent)}><Icon icon={X} /></ToolbarButton>
      </Toolbar>
    </KanbanBulkActions>
  )
}

type RecipeProps = {
  fixture: Fixture
  label: string
  counts: boolean
  metadata: boolean
  covers: boolean
  filter: string
  setFilter: (filter: string) => void
  onRetry: (event: Event) => void
  replay: () => void
  story: boolean
}

function BoardRecipe({ fixture, label, counts, metadata, covers, filter, setFilter, onRetry, replay, story }: RecipeProps) {
  const board = useKanban()
  const [value, selected, visibleCardIds, activeColumn, editor, saveState, editing, columnOrder, wipMode, collapsed] = useKanbanState(
    (s) => [s.value, s.selected, s.visibleCardIds, s.activeColumn, s.editor, s.saveState,
      writable(s), s.columnOrder, s.wipMode, s.collapsed] as const, sameFields)
  const [move, setMove] = React.useState<MoveRequest | null>(null)
  const [limitId, setLimitId] = React.useState<string | null>(null)
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [details, setDetails] = React.useState<Record<string, Detail>>({})
  const expandedColumn = value.columnOrder.includes(activeColumn) ? activeColumn : value.columnOrder[0]
  const count = Object.keys(value.cards).length
  const test = process.env.NODE_ENV === "development"
  React.useEffect(() => {
    if (!test) return
    const target = window as Window & { kfKanban?: object }
    target.kfKanban = {
      agent: testAgent,
      approvedAgent: testApprovedAgent,
      deniedAgent: testDeniedAgent,
    }
    return () => { delete target.kfKanban }
  }, [test])
  return (
    <>
      <header data-kanban-board-header className="flex flex-wrap items-end justify-between gap-3 pb-1 @max-[420px]:pe-10">
        <div className="min-w-0">
          <p data-kanban-eyebrow>{fixture === "large" ? "Fulfilment queue · 5,000 orders" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12"}</p>
          <h2 className="font-semibold tracking-tight">{label}</h2>
        </div>
        <div className={row}>
          {fixture === "large" && <FindOrder />}
          {story && <Button data-kanban-replay size="icon-sm" variant="ghost" className={headerGhost} aria-label="Replay" onClick={replay}><Icon icon={Play} /></Button>}
          {fixture !== "large" && fixture !== "fulfilment" && <Menu presentation="popover">
            <MenuTrigger aria-label={filter ? `Filter, ${filter} active` : "Filter"} render={<Button variant="ghost" size="sm" className={`${headerGhost} @max-[399px]:px-1.75`} />}>
              <Icon icon={ListFilter} /><span className="hidden @min-[400px]:inline">Filter</span>
              {filter && <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">1</span>}
            </MenuTrigger>
            <MenuContent align="end">
              {["", "Payments", "Delivery", "Receipts"].map((value) => <MenuItem key={value} value={value || "all"} onSelect={() => setFilter(value)}>{value || "All cards"}</MenuItem>)}
            </MenuContent>
          </Menu>}
          {editing && <Button variant="primary" size="sm" onClick={(event) => {
            if (!expandedColumn) { board.edit("column"); return }
            if (collapsed.includes(expandedColumn)) board.setCollapsed(expandedColumn, false, event.nativeEvent)
            board.edit("card", expandedColumn, undefined, "top")
          }}><Icon icon={Plus} />{expandedColumn ? "New card" : "New column"}</Button>}
        </div>
      </header>
      {visibleCardIds && <div className="flex items-center gap-2 text-xs text-muted-foreground">{visibleCardIds.length} of {count} cards<Button variant="ghost" size="sm" onClick={() => setFilter("")}>Clear filters to reorder</Button></div>}
      {fixture === "fulfilment" && <FulfilmentCommands />}
      <ColumnPicker counts={counts} />
      <KanbanViewport>
        {(columnOrder.length ? columnOrder : value.columnOrder).map((id) => value.columns[id] && (
          <Column key={id} id={id} counts={counts} metadata={metadata} covers={covers} details={details} openDetails={setDetailId} openMove={setMove} setLimit={setLimitId} />
        ))}
        {!value.columnOrder.length && <KanbanEmpty>No columns yet</KanbanEmpty>}
        {editing && <div data-kanban-add-column data-editing={editor?.kind === "column" && !editor.columnId ? "" : undefined}>
          {editor?.kind === "column" && !editor.columnId
            ? <InlineEditor />
            : <KanbanAddTrigger kind="column"><Icon icon={Plus} /><span data-kanban-new-column-label aria-hidden="true">Add column</span></KanbanAddTrigger>}
        </div>}
      </KanbanViewport>
      {selected.length > 0 && <BulkActions selected={selected} value={value} mode={wipMode} editable={editing} filtered={Boolean(visibleCardIds)} />}
      {saveState.status !== "idle" && <KanbanStatus data-kanban-save>
        {saveState.status === "rejected" ? saveState.message : saveState.status === "saving" ? "Saving…" : "Saved"}
        {saveState.status === "rejected" && <Button size="sm" variant="ghost" onClick={(event) => onRetry(event.nativeEvent)}>Retry</Button>}
      </KanbanStatus>}
      {limitId && <LimitDialog key={limitId} id={limitId} close={() => setLimitId(null)} />}
      {move && <MoveDialog ids={move} close={() => setMove(null)} />}
      {detailId && value.cards[detailId] && <DetailsDialog key={detailId} id={detailId} detail={details[detailId] ?? detailFor(detailId)} onChange={(detail) => setDetails((old) => ({ ...old, [detailId]: detail }))} close={() => setDetailId(null)} />}
      <RemoveDialog />
    </>
  )
}

const fulfilmentAgent = typeof window === "undefined" ? undefined : createAgent()
const testAgent = process.env.NODE_ENV === "development" ? fulfilmentAgent : undefined
const testApprovedAgent = testAgent && createAgent({ allow: () => true })
const testDeniedAgent = testAgent && createAgent({ allow: (step) => !step.confirm })

function FulfilmentCommands() {
  const { value } = useKanbanState()
  const [message, setMessage] = React.useState("")
  const run = async (action: string, args: unknown[]) => {
    const result = await fulfilmentAgent?.act({ steps: [{ ref: "Order fulfilment", action, args }] })
    setMessage(result?.error?.message ?? "")
  }
  const exists = Boolean(value.cards["ORD-1042"])
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" disabled={!exists || value.cardOrder.shipped?.includes("ORD-1042")} onClick={() => { void run("moveCard", ["ORD-1042", "shipped"]) }}>Ship ORD-1042</Button>
      <Button size="sm" disabled={!value.columns.packing} onClick={() => { void run("addCard", ["packing", "Replace torn carton"]) }}>Add packing task</Button>
      <Button size="sm" disabled={!exists} onClick={() => { void run("requestRemoveCard", ["ORD-1042"]) }}>Request removal</Button>
      {message && <p role="status" className="w-full text-xs text-destructive">{message}</p>}
    </div>
  )
}

const initialSelection: string[] = ["CHK-171", "CHK-176"]
const initialCollapse: string[] = ["shipped"]
const largeWindow = { estimatedCardHeight: 86, overscan: 4 }
const idleSave: SaveState = { status: "idle" }
const releaseWidth = "clamp(13rem, calc((100cqi - var(--kanban-rail-width,2.75rem) - 4 * var(--kanban-gap,.75rem) - 2px) / 4), 18rem)"
const triageWidth = "max(14rem, calc((100cqi - 2 * var(--kanban-rail-width,2.75rem) - 4 * var(--kanban-gap,.75rem) - 2px) / 3))"

function DemoBoard({ fixture: initialFixture, density, controlsStyle, progressLimit, allowCardDrag, allowColumnDrag, selectable, readOnly, wipMode, counts, metadata, covers, autoplay }: {
  fixture?: Fixture
  density?: Density
  controlsStyle?: React.CSSProperties
  progressLimit?: number
  allowCardDrag: boolean
  allowColumnDrag: boolean
  selectable: boolean
  readOnly: boolean
  wipMode: WipMode
  counts: boolean
  metadata: boolean
  covers: boolean
  autoplay: boolean
}) {
  const [fixture, setFixture] = React.useState(initialFixture ?? "release")
  React.useEffect(() => { setFixture(getFixture(initialFixture)) }, [initialFixture])
  const value = React.useMemo(() => fixture === "large" ? largeValue() : fixture === "fulfilment" ? fulfilmentValue : releaseValue, [fixture])
  return <ControlledBoard key={fixture} fixture={fixture} initialValue={value} density={fixture === "triage" ? "compact" : density ?? "comfortable"} controlsStyle={controlsStyle} progressLimit={progressLimit} allowCardDrag={allowCardDrag} allowColumnDrag={allowColumnDrag} selectable={selectable} readOnly={readOnly} wipMode={wipMode} counts={counts} metadata={metadata} covers={covers || fixture === "details"} autoplay={autoplay && fixture === "release"} />
}

type ControlledProps = Omit<Parameters<typeof DemoBoard>[0], "fixture" | "density"> & {
  fixture: Fixture
  initialValue: KanbanValue
  density: Density
}

function ControlledBoard({ fixture, initialValue, density, controlsStyle, progressLimit, allowCardDrag, allowColumnDrag, selectable, readOnly, wipMode, counts, metadata, covers, autoplay }: ControlledProps) {
  const [data, setData] = React.useState(initialValue)
  const [filter, setFilter] = React.useState("")
  const [saveState, setSaveState] = React.useState<SaveState>(idleSave)
  const [revision, setRevision] = React.useState(0)
  const [replay, setReplay] = React.useState(0)
  const [log, setLog] = React.useState<KanbanChangeDetails[]>([])
  const test = process.env.NODE_ENV === "development"
  const frame = React.useRef<HTMLDivElement>(null)
  const settle = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const op = React.useRef<{ id: string; revision: number } | undefined>(undefined)
  const retry = React.useRef<KanbanChangeDetails["command"] | undefined>(undefined)
  const board = React.useRef<ReturnType<typeof useKanban> | undefined>(undefined)
  React.useEffect(() => () => clearTimeout(settle.current), [])
  const value = React.useMemo(() => data.columns.progress && progressLimit !== undefined && data.columns.progress.wipLimit !== progressLimit
    ? { ...data, columns: { ...data.columns, progress: { ...data.columns.progress, wipLimit: progressLimit } } }
    : data, [data, progressLimit])
  const visible = React.useMemo(() => filter ? Object.keys(value.cards).filter((id) => metadataById[id]?.label === filter) : undefined, [value, filter])
  const label = fixture === "triage" ? "Checkout triage" : fixture === "large" ? "Shipment checks" : fixture === "fulfilment" ? "Order fulfilment" : "Checkout release"
  const onValueChange: NonNullable<KanbanOptions["onValueChange"]> = (next, details) => {
    if (test && fixture !== "large") setLog((old) => [...old, details])
    if (fixture === "save" && op.current) { details.cancel(); return }
    setData(next)
    if (fixture !== "save") return
    const command = details.command
    const pending = { id: details.operationId, revision }
    op.current = pending
    setSaveState({ status: "saving", operationId: pending.id })
    // Let the optimistic move settle before demonstrating a server conflict.
    const rejectMove = pending.revision === 0 && command.type === "move-cards"
    settle.current = setTimeout(() => {
      if (op.current !== pending) return
      op.current = undefined
      setRevision((old) => old + 1)
      if (rejectMove) {
        retry.current = command
        setData(value)
        setSaveState({ status: "rejected", operationId: pending.id, message: "Couldn’t save the move. Another teammate changed the board. The cards are back in their previous column." })
      } else {
        retry.current = undefined
        setSaveState({ status: "saved", operationId: pending.id })
      }
    }, rejectMove ? 1100 : 420)
  }
  return (
    <div ref={frame} data-kanban-triage={fixture === "triage" ? "" : undefined} className="relative w-full min-w-0 max-w-[var(--kanban-demo-width,76.25rem)]">
      <Kanban
        label={label}
        value={value}
        onValueChange={onValueChange}
        defaultSelected={fixture === "triage" ? initialSelection : undefined}
        defaultCollapsed={fixture === "triage" ? initialCollapse : undefined}
        windowing={fixture === "large" ? largeWindow : false}
        visibleCardIds={visible}
        readOnly={readOnly}
        density={density}
        allowCardDrag={allowCardDrag}
        allowColumnDrag={allowColumnDrag}
        selectable={selectable}
        wipMode={wipMode}
        revision={fixture === "save" ? revision : undefined}
        saveState={saveState}
        style={{
          ...(fixture === "triage" ? { "--kanban-column-width": triageWidth } : fixture !== "large" && fixture !== "fulfilment" ? { "--kanban-column-width": releaseWidth } : {}),
          ...controlsStyle,
        } as React.CSSProperties}
      >
        <BoardMount board={board} label={label} fixture={fixture} counts={counts} metadata={metadata} covers={covers} filter={filter} setFilter={setFilter} story={autoplay} replay={() => setReplay((old) => old + 1)} onRetry={(event) => {
          const command = retry.current
          if (command?.type === "move-cards") board.current?.moveCards(command.move.cardIds, command.move.to.columnId, command.move.to.index, event)
        }} />
      </Kanban>
      <Story frame={frame} board={board} enabled={autoplay && allowCardDrag && !readOnly && !filter && (value.columns.progress?.wipLimit ?? 3) >= 3} replay={replay} />
      {test && fixture !== "large" && <div hidden data-kanban-change={JSON.stringify(log.map(({ reason, source, operationId, command }) => ({ reason, source, operationId, command })))} data-kanban-value={JSON.stringify(value)} />}
    </div>
  )
}

function BoardMount({ board, ...props }: RecipeProps & { board: React.RefObject<ReturnType<typeof useKanban> | undefined> }) {
  const api = useKanban()
  React.useEffect(() => {
    board.current = api
    return () => { board.current = undefined }
  }, [api, board])
  return <BoardRecipe {...props} />
}

/* The same keyboard draft is available in the narrow stage, where the next column
   has no measurable box until it becomes active. Play only the current beat. */
function Story({ frame, board, enabled, replay }: {
  frame: React.RefObject<HTMLDivElement | null>
  board: React.RefObject<ReturnType<typeof useKanban> | undefined>
  enabled: boolean
  replay: number
}) {
  const cursor = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const root = frame.current
    const pointer = cursor.current
    if (!root || !pointer || !enabled || !replay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = "CHK-171"
    const findCard = () => root.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id=${id}]`)
    const findColumn = (column: string) => root.querySelector<HTMLElement>(`[data-slot=kanban-column][data-column-id=${column}]`)
    const getHandle = () => findCard()?.querySelector<HTMLElement>("[data-slot=kanban-card-handle]")
    const key = (key: string) => board.current?.keyCard(new KeyboardEvent("keydown", { key, cancelable: true }), id)
    const arrow = (direction: number) => (getComputedStyle(root).direction === "rtl" ? -direction : direction) > 0 ? "ArrowRight" : "ArrowLeft"
    const aim = (target: HTMLElement | null | undefined) => {
      if (!target || !target.getClientRects().length) return
      const base = root.getBoundingClientRect()
      const rect = target.getBoundingClientRect()
      pointer.style.setProperty("--story-x", `${rect.left + rect.width / 2 - base.left}px`)
      pointer.style.setProperty("--story-y", `${rect.top + rect.height / 2 - base.top}px`)
      pointer.hidden = false
    }
    let index = 0
    let running = true
    let visible = false
    let pickedUp = false
    let opened = false
    let until = 0
    let delay = 0
    let timer: number | undefined
    const beats: [number, () => void][] = [
      [850, () => {
        if (findCard()?.dataset.columnId !== "progress") board.current?.moveCard(id, "progress", 0)
        board.current?.showColumn("progress")
      }],
      [720, () => aim(getHandle())],
      [470, () => { key(" "); pickedUp = true }],
      [890, () => {
        key(arrow(1))
        key("End")
        aim(findColumn("review")?.querySelector<HTMLElement>("[data-slot=kanban-drop-indicator]") ?? getHandle())
      }],
      [1600, () => {
        key(" ")
        pickedUp = false
        board.current?.showColumn("review")
      }],
      [550, () => aim(findCard()?.querySelector<HTMLElement>("[data-kanban-detail]"))],
      [2650, () => {
        findCard()?.querySelector<HTMLElement>("[data-kanban-detail]")?.click()
        opened = true
        pointer.hidden = true
      }],
      [1000, () => closeDetails()],
      [650, () => aim(getHandle())],
      [500, () => { key(" "); pickedUp = true }],
      [950, () => {
        key(arrow(-1))
        key("Home")
        aim(findColumn("progress")?.querySelector<HTMLElement>("[data-slot=kanban-column-header]") ?? getHandle())
      }],
      [1850, () => { key(" "); pickedUp = false; board.current?.showColumn("progress"); pointer.hidden = true }],
    ]
    const closeDetails = () => {
      if (opened) document.querySelector<HTMLElement>("[data-kanban-play-close]")?.click()
      opened = false
    }
    // A person reaching for the board takes over from the tour: a real pointer move stops it.
    const stop = () => {
      if (!running) return
      running = false
      window.clearTimeout(timer)
      observer.disconnect()
      pointer.hidden = true
      if (pickedUp) key("Escape")
      root.removeEventListener("pointermove", interrupt)
      document.removeEventListener("pointerdown", interrupt, true)
      document.removeEventListener("keydown", interrupt, true)
      document.removeEventListener("focusin", interrupt, true)
    }
    const interrupt = (event: Event) => {
      if (event.isTrusted && event.type === "pointermove") closeDetails()
      const target = event.target
      if (event.isTrusted && (event.type !== "focusin" || (target instanceof Element && !root.contains(target) && !target.closest("[data-kanban-details]")))) stop()
    }
    const step = () => {
      timer = undefined
      if (!running || !visible) return
      const beat = beats[index++]
      if (!beat) { stop(); return }
      const [hold, act] = beat
      act()
      schedule(hold)
    }
    const schedule = (wait: number) => {
      window.clearTimeout(timer)
      delay = wait
      if (!visible || !running) return
      until = performance.now() + wait
      timer = window.setTimeout(step, wait)
    }
    const observer = new IntersectionObserver(([entry]) => {
      const next = entry.isIntersecting && entry.intersectionRatio >= 0.55
      if (visible === next) return
      visible = next
      if (!visible) {
        if (timer !== undefined) delay = Math.max(0, until - performance.now())
        window.clearTimeout(timer)
        timer = undefined
        pointer.hidden = true
      } else schedule(delay)
    }, { threshold: [0, 0.55] })
    observer.observe(root)
    root.addEventListener("pointermove", interrupt)
    document.addEventListener("pointerdown", interrupt, true)
    document.addEventListener("keydown", interrupt, true)
    document.addEventListener("focusin", interrupt, true)
    return stop
  }, [board, enabled, frame, replay])
  return <div ref={cursor} hidden aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 translate-x-(--story-x) translate-y-(--story-y) transition-transform duration-[calc(500ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none">
    <svg width="20" height="24" viewBox="0 0 20 24" className="fill-foreground stroke-background drop-shadow-sm" strokeWidth="1.5">
      <path d="M3 2v17l4.7-4.9 3.5 7.3 3-1.5-3.6-7.1 6.7-1.2z" />
    </svg>
  </div>
}

export default function KanbanDemo({
  fixture,
  density = "comfortable",
  columnWidth = 288,
  columnGap = 12,
  radius = 14,
  counts = true,
  metadata = true,
  covers = false,
  cardChrome = "on intent",
  placeholder = "",
  columnFace = "",
  cardFace = "",
  cardInk = "",
  dropAccent = "",
  limitInk = "",
  allowCardDrag = true,
  allowColumnDrag = true,
  selectable = true,
  readOnly = false,
  wipMode = "hard",
  progressLimit = 3,
  autoplay = true,
}: {
  fixture?: Fixture
  density?: Density
  columnWidth?: number
  columnGap?: number
  radius?: number
  counts?: boolean
  metadata?: boolean
  covers?: boolean
  cardChrome?: CardChrome
  placeholder?: string
  columnFace?: string
  cardFace?: string
  cardInk?: string
  dropAccent?: string
  limitInk?: string
  allowCardDrag?: boolean
  allowColumnDrag?: boolean
  selectable?: boolean
  readOnly?: boolean
  wipMode?: WipMode
  progressLimit?: number
  autoplay?: boolean
}) {
  const style = {
    ...(columnWidth !== 288 ? { "--kanban-column-width": `${columnWidth}px` } : null),
    ...(columnGap !== 12 ? { "--kanban-gap": `${columnGap}px` } : null),
    ...(radius !== 14 ? { "--kanban-radius": `${radius}px` } : null),
    ...(cardChrome === "always" ? { "--kanban-chrome-rest": 1 } : null),
    ...(placeholder ? { "--kanban-placeholder": placeholder } : null),
    ...(columnFace ? { "--kanban-column-face": columnFace } : null),
    ...(cardFace ? { "--kanban-card-face": cardFace } : null),
    ...(cardInk ? { "--kanban-card-ink": cardInk } : null),
    ...(dropAccent ? { "--kanban-drop-accent": dropAccent } : null),
    ...(limitInk ? { "--kanban-limit-ink": limitInk } : null),
  } as React.CSSProperties
  return <DemoBoard fixture={fixture} density={density} controlsStyle={style} progressLimit={progressLimit === 3 ? undefined : progressLimit} allowCardDrag={allowCardDrag} allowColumnDrag={allowColumnDrag} selectable={selectable} readOnly={readOnly} wipMode={wipMode} counts={counts} metadata={metadata} covers={covers} autoplay={autoplay} />
}
