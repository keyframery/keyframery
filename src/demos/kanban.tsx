"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Circle, CircleCheck, CircleDot, Ellipsis, GripVertical, ListFilter, PanelRightClose, PanelRightOpen, Play, Plus, Square, SquareCheck, X } from "lucide-react"
import { createAgent } from "@ui-sdk/react/agent"

import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Kanban, KanbanActions, KanbanAddTrigger, KanbanBulkActions, KanbanCard, KanbanCardCover, KanbanCardHandle,
  KanbanCardMeta, KanbanCardSelect, KanbanCardTitle, KanbanCollapseTrigger, KanbanColumn, KanbanColumnBody,
  KanbanColumnCount, KanbanColumnHandle, KanbanColumnHeader, KanbanColumnPicker, KanbanColumnTitle, KanbanDropIndicator,
  KanbanEditor, KanbanEmpty, KanbanList, KanbanStatus, KanbanViewport, useKanban, useKanbanState,
  type KanbanChangeDetails, type KanbanOptions, type KanbanValue, type SaveState,
} from "@/components/ui/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  columnGap: { type: "slider", label: "Column gap", min: 0, max: 28, step: 1, default: 14, unit: "px", group: "Layout" },
  radius: { type: "slider", label: "Corners", min: 0, max: 24, step: 1, default: 12, unit: "px", group: "Layout" },
  counts: { type: "switch", label: "Counts", default: true, group: "Layout" },
  metadata: { type: "switch", label: "Card metadata", default: true, group: "Layout" },
  covers: { type: "switch", label: "Covers", default: false, group: "Layout" },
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
type Glyph = typeof Circle

const checkout = [
  ["ready", "Ready", [
    ["CHK-188", "Show delivery estimate before payment", "Delivery", "AG", "Dec 8"],
    ["CHK-192", "Add company name to receipts", "Receipts", "JL", "Dec 9"],
    ["CHK-196", "Clarify which items ship separately", "Delivery", "MR"],
    ["CHK-201", "Restore a saved cart on sign-in", "Cart", "SN"],
  ]],
  ["progress", "In progress", [
    ["CHK-171", "Keep shipping details after a payment retry", "Payments", "MR", "Dec 4"],
    ["CHK-176", "Add VAT details to business receipts", "Receipts", "JL", "Dec 5"],
    ["CHK-183", "Update address validation for apartments", "Delivery", "AG", "Dec 5"],
  ]],
  ["review", "Review", [
    ["CHK-163", "Confirm regional tax totals", "Taxes", "SN", "Dec 4"],
    ["CHK-167", "Check refunds on split payments", "Payments", "MR"],
  ]],
  ["shipped", "Shipped", []],
] as const

const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
const metadataById: Record<string, { label: string; owner: string; date?: string }> = {}
const statusIcon: Record<string, Glyph> = { ready: Circle, progress: CircleDot, review: ArrowUpRight, shipped: CircleCheck }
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

export function largeValue(): KanbanValue {
  const stages = ["Intake", "Qualify", "Prepare", "Development", "Review", "Acceptance", "Ready", "Rollout", "Monitoring", "Done"]
  const work = ["Validate checkout totals", "Review carrier estimates for remote addresses", "Audit invoice rounding", "Reconcile partial refunds with the payment provider"]
  const value: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
  stages.forEach((title, lane) => {
    const columnId = `stage-${lane + 1}`
    value.columnOrder.push(columnId)
    value.columns[columnId] = { id: columnId, title }
    value.cardOrder[columnId] = Array.from({ length: 500 }, (_, row) => {
      const id = `ORD-${1000 + lane * 500 + row}`
      value.cards[id] = { id, title: work[(row + lane) % work.length] }
      return id
    })
  })
  return value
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

const smallKey = "h-7 w-7 shrink-0 px-0 text-muted-foreground"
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

function CardMeta({ id, tag, due }: { id: string; tag?: string; due?: string }) {
  const metadata = metadataById[id]
  if (!metadata) return null
  return (
    <KanbanCardMeta value={id} className="flex min-w-0 items-center justify-between gap-2">
      <Badge variant="secondary">{tag || metadata.label}</Badge>
      <span className="ms-auto flex items-center gap-2">
        {metadata.date && <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"><Icon icon={CalendarDays} />{due || metadata.date}</span>}
        <Avatar size="sm" role="img" aria-label={owners[metadata.owner]}><AvatarFallback>{metadata.owner}</AvatarFallback></Avatar>
      </span>
    </KanbanCardMeta>
  )
}

function Choice({ name, value, items, onChange }: {
  name: string
  value: string
  items: { id: string; title: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} items={items.map(({ id, title }) => ({ value: id, label: title }))} onValueChange={(next) => next !== null && onChange(next)}>
      <SelectTrigger aria-label={name} className="min-w-0"><SelectValue /></SelectTrigger>
      <SelectContent>
        {items.map(({ id, title }) => <SelectItem key={id} value={id}><SelectItemText>{title}</SelectItemText></SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function InlineEditor() {
  const board = useKanban()
  const { value, editor } = useKanbanState()
  const composing = React.useRef(false)
  const field = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    field.current?.focus()
    field.current?.select()
  }, [])
  if (!editor) return null
  const title = (editor.cardId && value.cards[editor.cardId]?.title) ||
    (editor.kind === "column" && editor.columnId ? value.columns[editor.columnId]?.title : "") || ""
  return (
    <KanbanEditor
      className="grid gap-2 py-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!composing.current && field.current) board.submitEditor(field.current.value, event.nativeEvent)
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.stopPropagation()
          board.closeEditor()
        }
        if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current)) event.preventDefault()
      }}
    >
      <Field invalid={Boolean(editor.error)}>
        <FieldLabel className="sr-only">{editor.kind === "card" ? "Card title" : "Column title"}</FieldLabel>
        <FieldControl render={<Input ref={field} />} defaultValue={title} placeholder={editor.kind === "card" ? "Card title" : "Column title"} onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }} />
        {editor.error && <FieldError match>{editor.error}</FieldError>}
      </Field>
      <span className={row}>
        <Button variant="primary" type="submit" size="sm">Save</Button>
        <Button variant="ghost" type="button" size="sm" onClick={() => board.closeEditor()}>Cancel</Button>
      </span>
    </KanbanEditor>
  )
}

function RemoveDialog() {
  const board = useKanban()
  const { value, removal } = useKanbanState()
  const kind = removal?.kind ?? "card"
  const id = removal?.id ?? ""
  const title = (kind === "card" ? value.cards[id]?.title : value.columns[id]?.title) ?? id
  return (
    <AlertDialog open={Boolean(removal)} onOpenChange={(open) => { if (!open) board.closeRemoval() }}>
      <AlertDialogContent>
        <AlertDialogTitle>Remove {kind === "card" ? id : title}?</AlertDialogTitle>
        <AlertDialogDescription>{title} will be removed from this board.</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose>Cancel</AlertDialogClose>
          <Button variant="destructive" aria-label={`Confirm remove ${id}`} data-agent-confirm={`Removes ${id} from the board`} onClick={(event) => board.confirmRemoval(event.nativeEvent)}>Remove {kind}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function MoveDialog({ ids, close }: { ids: string[]; close: () => void }) {
  const board = useKanban()
  const { value, visibleCardIds } = useKanbanState()
  const origin = value.columnOrder.find((id) => value.cardOrder[id].includes(ids[0]))
  const [column, setColumn] = React.useState(visibleCardIds ? value.columnOrder.find((id) => id !== origin) ?? "" : origin ?? "")
  const [position, setPosition] = React.useState("bottom")
  const [anchor, setAnchor] = React.useState("")
  const positions = [
    { id: "top", title: "Top" }, { id: "bottom", title: "Bottom" },
    { id: "before", title: "Before card" }, { id: "after", title: "After card" },
  ]
  const targetIds = (value.cardOrder[column] ?? []).filter((id) => !ids.includes(id))
  const anchorNeeded = position === "before" || position === "after"
  const targetCard = targetIds.includes(anchor) ? anchor : targetIds[0]
  const index = position === "top" ? 0 : position === "bottom" || !targetCard ? undefined : targetIds.indexOf(targetCard) + (position === "after" ? 1 : 0)
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogContent finalFocus="none">
        <DialogTitle>{ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards`}</DialogTitle>
        <DialogDescription>Choose the column and position.</DialogDescription>
        <div className={panel}>
          <Choice name="Destination" value={column} items={value.columnOrder.filter((id) => !visibleCardIds || id !== origin).map((id) => value.columns[id])} onChange={setColumn} />
          {!visibleCardIds && <Choice name="Position" value={position} items={targetIds.length ? positions : positions.slice(0, 2)} onChange={setPosition} />}
          {!visibleCardIds && anchorNeeded && targetCard && <Choice name="At card" value={targetCard} items={targetIds.map((id) => ({ id, title: `${id} · ${value.cards[id].title}` }))} onChange={setAnchor} />}
        </div>
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" disabled={!column} onClick={(event) => {
            try { board.moveCards(ids, column, visibleCardIds ? undefined : index, event.nativeEvent) }
            finally { close() }
          }}>Move</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

type MoveRequest = string[]
type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }
const emptyDetail: Detail = { label: "", due: "", attachment: "", checked: false, comments: [] }

function DetailsDialog({ id, detail, onChange, close }: { id: string; detail: Detail; onChange: (detail: Detail) => void; close: () => void }) {
  const { value, readOnly } = useKanbanState()
  const [comment, setComment] = React.useState("")
  const [draft, setDraft] = React.useState(detail)
  const source = metadataById[id]
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close() }}>
      <DialogContent data-kanban-details className="max-h-[min(680px,90dvh)] overflow-y-auto">
        <DialogTitle>{value.cards[id]?.title}</DialogTitle>
        <DialogDescription>{id}{source ? ` · ${owners[source.owner]}` : ""}</DialogDescription>
        <div className="grid gap-4 text-sm">
          {id === "CHK-171" && <><ReleaseCover /><p>Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p></>}
          <div className="grid grid-cols-2 gap-3">
            <Field><FieldLabel>Label</FieldLabel><FieldControl render={<Input />} disabled={readOnly} value={draft.label || source?.label || ""} onChange={(event) => setDraft({ ...draft, label: event.currentTarget.value })} /></Field>
            <Field><FieldLabel>Due date</FieldLabel><FieldControl render={<Input />} disabled={readOnly} value={draft.due || source?.date || ""} onChange={(event) => setDraft({ ...draft, due: event.currentTarget.value })} /></Field>
          </div>
          <Field><FieldLabel>Attachment reference</FieldLabel><FieldControl render={<Input />} disabled={readOnly} value={draft.attachment} placeholder="QA recording URL or file name" onChange={(event) => setDraft({ ...draft, attachment: event.currentTarget.value })} /></Field>
          <label className={row}><input type="checkbox" disabled={readOnly} checked={draft.checked} onChange={(event) => setDraft({ ...draft, checked: event.currentTarget.checked })} /> QA payment retry verified</label>
          <section aria-label="Activity" className="grid gap-2">
            <h3 className="font-medium">Activity</h3>
            <p className="text-muted-foreground">Added to the checkout board.</p>
            {draft.comments.map((text, index) => <p className="rounded-md bg-muted px-3 py-2" key={index}>{text}</p>)}
            {!readOnly && <form className={row} onSubmit={(event) => {
              event.preventDefault()
              const text = comment.trim()
              if (!text) return
              setDraft({ ...draft, comments: [...draft.comments, text] })
              setComment("")
            }}>
              <Input aria-label="Comment" value={comment} onChange={(event) => setComment(event.currentTarget.value)} />
              <Button type="submit" size="sm" disabled={!comment.trim()}>Comment</Button>
            </form>}
          </section>
        </div>
        <DialogFooter>
          <DialogClose data-kanban-play-close>{readOnly ? "Close" : "Cancel"}</DialogClose>
          {!readOnly && <Button variant="primary" onClick={() => { onChange(draft); close() }}>Save details</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ColumnActions({ id, order }: { id: string; order: string[] }) {
  const board = useKanban()
  const { value, collapsed } = useKanbanState()
  const index = order.indexOf(id)
  const title = value.columns[id].title
  return (
    <Menu>
      <MenuTrigger aria-label={`Actions for ${title}`} className={smallKey}><Icon icon={Ellipsis} /></MenuTrigger>
      <MenuContent className="min-w-36" align="end">
        <MenuItem value="rename" onSelect={() => board.edit("column", id)}>Rename column</MenuItem>
        <MenuItem value="collapse" onSelect={(event) => { board.setCollapsed(id, !collapsed.includes(id), event) }}>{collapsed.includes(id) ? "Expand column" : "Collapse column"}</MenuItem>
        <MenuItem value="earlier" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, index - 1, event) }}>Move earlier</MenuItem>
        <MenuItem value="later" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, index + 1, event) }}>Move later</MenuItem>
        <MenuItem value="first" disabled={index === 0} onSelect={(event) => { board.moveColumn(id, 0, event) }}>Move first</MenuItem>
        <MenuItem value="last" disabled={index === order.length - 1} onSelect={(event) => { board.moveColumn(id, order.length - 1, event) }}>Move last</MenuItem>
        <MenuItem value="remove" destructive disabled={value.cardOrder[id].length !== 0} onSelect={() => { board.requestRemoveColumn(id) }}>Remove column</MenuItem>
      </MenuContent>
    </Menu>
  )
}

function Ticket({ id, column, metadata, covers, detail, openDetails, openMove }: {
  id: string
  column: string
  metadata: boolean
  covers: boolean
  detail?: Detail
  openDetails: (id: string) => void
  openMove: (ids: MoveRequest) => void
  }) {
  const board = useKanban()
  const state = useKanbanState()
  const title = state.value.cards[id].title
  const selected = state.selected.includes(id)
  const editing = state.editor?.cardId === id
  const writable = !state.readOnly && !state.disabled && state.saveState.status !== "saving"
  return (
    <KanbanCard value={id}>
      <div className={row}>
        {state.selectable && !state.disabled && <KanbanCardSelect value={id}><Icon icon={selected ? SquareCheck : Square} /></KanbanCardSelect>}
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">{id}</span>
        <KanbanActions className="ms-auto flex items-center">
          {state.allowCardDrag && !state.disabled && <KanbanCardHandle value={id}><Icon icon={GripVertical} /></KanbanCardHandle>}
          <Menu>
            <MenuTrigger aria-label={`Actions for ${id}`} disabled={state.disabled} className={smallKey}><Icon icon={Ellipsis} /></MenuTrigger>
            <MenuContent className="min-w-36" align="end">
              <MenuItem value="details" onSelect={() => openDetails(id)}>Open details</MenuItem>
              {writable && <>
                <MenuItem value="move" onSelect={() => openMove([id])}>Move card</MenuItem>
                <MenuItem value="edit" onSelect={() => board.edit("card", column, id)}>Edit title</MenuItem>
                <MenuItem value="remove" destructive onSelect={() => { board.requestRemoveCard(id) }}>Remove card</MenuItem>
              </>}
            </MenuContent>
          </Menu>
        </KanbanActions>
      </div>
      {covers && id === "CHK-171" && <KanbanCardCover value={id}><ReleaseCover /></KanbanCardCover>}
      {editing ? <InlineEditor /> : (
        <KanbanCardTitle value={id}>
          <button
            type="button"
            title={title}
            data-kanban-detail={id}
            className="block w-full rounded-sm text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => openDetails(id)}
            disabled={state.disabled}
          >{title}</button>
        </KanbanCardTitle>
      )}
      {metadata && <CardMeta id={id} tag={detail?.label} due={detail?.due} />}
    </KanbanCard>
  )
}

function Column({ id, counts, metadata, covers, details, openDetails, openMove }: {
  id: string
  counts: boolean
  metadata: boolean
  covers: boolean
  details: Record<string, Detail>
  openDetails: (id: string) => void
  openMove: (ids: MoveRequest) => void
}) {
  const state = useKanbanState()
  const { value, visibleCardIds, windows, editor, collapsed } = state
  const column = value.columns[id]
  const ids = value.cardOrder[id]
  const visible = visibleCardIds ? ids.filter((cardId) => visibleCardIds.includes(cardId)) : ids
  const windowed = windows[id]
  const folded = collapsed.includes(id)
  const writable = !state.readOnly && !state.disabled && state.saveState.status !== "saving"
  const editingTitle = editor?.kind === "column" && editor.columnId === id
  const addingCard = editor?.kind === "card" && !editor.cardId && editor.columnId === id
  return (
    <KanbanColumn value={id}>
      <KanbanColumnHeader value={id}>
        {writable && state.allowColumnDrag && !folded && <KanbanColumnHandle value={id}><Icon icon={GripVertical} /></KanbanColumnHandle>}
        {!folded && <Icon icon={statusIcon[id] ?? Circle} />}
        <KanbanColumnTitle value={id}>{column.title}</KanbanColumnTitle>
        {counts && <KanbanColumnCount value={id} />}
        <KanbanActions className="ms-auto flex shrink-0 items-center">
          <KanbanCollapseTrigger value={id}><Icon icon={folded ? PanelRightOpen : PanelRightClose} /></KanbanCollapseTrigger>
          {writable && !folded && <ColumnActions id={id} order={value.columnOrder} />}
        </KanbanActions>
      </KanbanColumnHeader>
      {editingTitle && <InlineEditor />}
      <KanbanColumnBody value={id} className={!state.windowing ? "max-h-[29rem]" : undefined}>
        {!folded && <>
          <KanbanList value={id}>
            {(state.windowing && windowed ? windowed.items.map((item) => item.key) : visible).map((cardId) => value.cards[cardId] && (
              <Ticket key={cardId} id={cardId} column={id} metadata={metadata} covers={covers} detail={details[cardId]} openDetails={openDetails} openMove={openMove} />
            ))}
          </KanbanList>
          {!visible.length && <KanbanEmpty><Icon icon={statusIcon[id] ?? Circle} />{visibleCardIds ? "No matching cards" : id === "shipped" ? "No cards shipped yet" : "No cards yet"}</KanbanEmpty>}
          {addingCard ? <InlineEditor /> : writable && <KanbanAddTrigger kind="card" value={id}><Icon icon={Plus} />Add card</KanbanAddTrigger>}
        </>}
      </KanbanColumnBody>
      <KanbanDropIndicator value={id} />
    </KanbanColumn>
  )
}

function ColumnPicker() {
  const board = useKanban()
  const { value, activeColumn } = useKanbanState()
  const order = value.columnOrder
  const index = Math.max(0, order.indexOf(activeColumn))
  if (!order.length) return null
  return (
    <KanbanColumnPicker aria-label="Board columns">
      <Choice name="Column" value={order[index]} items={order.map((id) => value.columns[id])} onChange={(id) => board.showColumn(id)} />
      <span dir="ltr" className="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{index + 1} / {order.length}</span>
      <Button variant="ghost" className={smallKey} aria-label="Previous column" disabled={index === 0} onClick={() => board.showColumn(order[index - 1])}><span className="rtl:rotate-180"><Icon icon={ArrowLeft} /></span></Button>
      <Button variant="ghost" className={smallKey} aria-label="Next column" disabled={index === order.length - 1} onClick={() => board.showColumn(order[index + 1])}><span className="rtl:rotate-180"><Icon icon={ArrowRight} /></span></Button>
    </KanbanColumnPicker>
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
  const state = useKanbanState()
  const board = useKanban()
  const { value, selected, visibleCardIds, activeColumn, editor, saveState } = state
  const [move, setMove] = React.useState<MoveRequest | null>(null)
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [details, setDetails] = React.useState<Record<string, Detail>>({})
  const expandedColumn = value.columnOrder.includes(activeColumn) ? activeColumn : value.columnOrder[0]
  const writable = !state.readOnly && !state.disabled && saveState.status !== "saving"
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
      <header className={`flex flex-wrap items-center justify-between gap-3 pb-2${story ? " @max-[400px]:pe-9" : ""}`}>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight @min-[620px]:text-2xl">{label}</h2>
          <p className="text-xs text-muted-foreground">{fixture === "large" ? "5,000 shipment checks" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12"}</p>
        </div>
        <div className={row}>
          {story && <Button data-kanban-replay size="icon-sm" variant="ghost" aria-label="Replay" onClick={replay}><Icon icon={Play} /></Button>}
          {fixture !== "large" && fixture !== "fulfilment" && <Menu>
            <MenuTrigger aria-label="Filter"><Icon icon={ListFilter} /><span className="hidden @min-[400px]:inline">{filter || "Filter"}</span></MenuTrigger>
            <MenuContent align="end">
              {["", "Payments", "Delivery", "Receipts"].map((value) => <MenuItem key={value} value={value || "all"} onSelect={() => setFilter(value)}>{value || "All cards"}</MenuItem>)}
            </MenuContent>
          </Menu>}
          {writable && expandedColumn && <Button variant="primary" size="sm" onClick={() => board.edit("card", expandedColumn)}><Icon icon={Plus} />New card</Button>}
        </div>
      </header>
      {visibleCardIds && <div className="flex items-center gap-2 text-xs text-muted-foreground">{visibleCardIds.length} of {count} cards<Button variant="ghost" size="sm" onClick={() => setFilter("")}>Clear filters to reorder</Button></div>}
      {fixture === "large" && <form className={row} onSubmit={(event) => {
        event.preventDefault()
        const id = new FormData(event.currentTarget).get("card")
        if (typeof id === "string") board.focusCard(id.trim())
      }}>
        <Input name="card" aria-label="Card ID" placeholder="ORD-1042" className="w-36" />
        <Button type="submit" size="sm">Go to card</Button>
      </form>}
      {fixture === "fulfilment" && <FulfilmentCommands />}
      <ColumnPicker />
      {selected.some((id) => value.cards[id]) && <KanbanBulkActions>
        <Toolbar className="w-full shadow-none" aria-label="Selection actions">
          <span className="me-auto px-2 text-sm font-medium">{selected.length} selected</span>
          <ToolbarButton disabled={!writable} onClick={() => setMove(selected)}>Move to</ToolbarButton>
          <ToolbarButton aria-label="Clear selection" onClick={(event) => board.clearSelection(event.nativeEvent)}><Icon icon={X} /></ToolbarButton>
        </Toolbar>
      </KanbanBulkActions>}
      <KanbanViewport>
        {(state.columnOrder.length ? state.columnOrder : value.columnOrder).map((id) => value.columns[id] && (
          <Column key={id} id={id} counts={counts} metadata={metadata} covers={covers} details={details} openDetails={setDetailId} openMove={setMove} />
        ))}
        {!value.columnOrder.length && <KanbanEmpty>No columns yet</KanbanEmpty>}
      </KanbanViewport>
      <footer className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
        <span>{count} {count === 1 ? "card" : "cards"} across {value.columnOrder.length} {value.columnOrder.length === 1 ? "column" : "columns"}</span>
        {writable && <KanbanAddTrigger kind="column"><Icon icon={Plus} />Add column</KanbanAddTrigger>}
      </footer>
      {editor?.kind === "column" && !editor.columnId && <InlineEditor />}
      <KanbanStatus>
        {saveState.status === "saving" ? "Saving…" : saveState.status === "saved" ? "Saved" : saveState.status === "rejected" ? saveState.message : state.message}
        {saveState.status === "rejected" && <Button size="sm" variant="ghost" onClick={(event) => onRetry(event.nativeEvent)}>Retry</Button>}
      </KanbanStatus>
      {move && <MoveDialog ids={move} close={() => setMove(null)} />}
      {detailId && value.cards[detailId] && <DetailsDialog key={detailId} id={detailId} detail={details[detailId] ?? emptyDetail} onChange={(detail) => setDetails((old) => ({ ...old, [detailId]: detail }))} close={() => setDetailId(null)} />}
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
const triageLayout = "[&_[data-slot=kanban-column]:not([data-collapsed])]:rounded-none [&_[data-slot=kanban-column]:not([data-collapsed])]:border-s [&_[data-slot=kanban-column]:not([data-collapsed])]:border-border [&_[data-slot=kanban-column]:not([data-collapsed])]:shadow-none! [&_[data-slot=kanban-card]]:rounded-none [&_[data-slot=kanban-card]]:border-b [&_[data-slot=kanban-card]]:border-border [&_[data-slot=kanban-card]]:shadow-none! [&_[data-slot=kanban-list]]:gap-0!"
const triageWidth = "max(15rem, calc((100cqi - 4rem - 3 * var(--kanban-gap, .875rem) - 2px) / 3))"

function DemoBoard({ fixture: initialFixture, density, controlsStyle, progressLimit, allowCardDrag, allowColumnDrag, selectable, readOnly, wipMode, counts, metadata, covers, autoplay }: {
  fixture?: Fixture
  density?: Density
  controlsStyle?: React.CSSProperties
  progressLimit: number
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
  const value = React.useMemo(() => data.columns.progress && data.columns.progress.wipLimit !== progressLimit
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
    settle.current = setTimeout(() => {
      if (op.current !== pending) return
      op.current = undefined
      setRevision((old) => old + 1)
      if (pending.revision === 0 && command.type === "move-cards") {
        retry.current = command
        setData(value)
        setSaveState({ status: "rejected", operationId: pending.id, message: "Couldn’t save the move. Another teammate changed the board. The cards are back in their previous column." })
      } else {
        retry.current = undefined
        setSaveState({ status: "saved", operationId: pending.id })
      }
    }, 420)
  }
  return (
    <div ref={frame} className="relative w-full min-w-0 max-w-[1220px]">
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
        className={fixture === "triage" ? triageLayout : undefined}
        style={fixture === "triage" ? { "--kanban-column-width": triageWidth, ...controlsStyle } as React.CSSProperties : controlsStyle}
      >
        <BoardMount board={board} label={label} fixture={fixture} counts={counts} metadata={metadata} covers={covers} filter={filter} setFilter={setFilter} story={autoplay} replay={() => setReplay((old) => old + 1)} onRetry={(event) => {
          const command = retry.current
          if (command?.type === "move-cards") board.current?.moveCards(command.move.cardIds, command.move.to.columnId, command.move.to.index, event)
        }} />
      </Kanban>
      <Story frame={frame} board={board} enabled={autoplay && allowCardDrag && !readOnly && !filter && progressLimit >= 3} replay={replay} />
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
        pointer.hidden = true
      }],
      [1000, () => document.querySelector<HTMLElement>("[data-kanban-play-close]")?.click()],
      [650, () => aim(getHandle())],
      [500, () => { key(" "); pickedUp = true }],
      [950, () => {
        key(arrow(-1))
        key("Home")
        aim(findColumn("progress")?.querySelector<HTMLElement>("[data-slot=kanban-column-header]") ?? getHandle())
      }],
      [1850, () => { key(" "); pickedUp = false; board.current?.showColumn("progress"); pointer.hidden = true }],
    ]
    const stop = () => {
      if (!running) return
      running = false
      window.clearTimeout(timer)
      observer.disconnect()
      pointer.hidden = true
      if (pickedUp) key("Escape")
      document.removeEventListener("pointerdown", interrupt, true)
      document.removeEventListener("keydown", interrupt, true)
      document.removeEventListener("focusin", interrupt, true)
    }
    const interrupt = (event: Event) => {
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
  columnGap = 14,
  radius = 12,
  counts = true,
  metadata = true,
  covers = false,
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
    ...(columnGap !== 14 ? { "--kanban-gap": `${columnGap}px` } : null),
    ...(radius !== 12 ? { "--kanban-radius": `${radius}px` } : null),
    ...(columnFace ? { "--kanban-column-face": columnFace } : null),
    ...(cardFace ? { "--kanban-card-face": cardFace } : null),
    ...(cardInk ? { "--kanban-card-ink": cardInk } : null),
    ...(dropAccent ? { "--kanban-drop-accent": dropAccent } : null),
    ...(limitInk ? { "--kanban-limit-ink": limitInk } : null),
  } as React.CSSProperties
  return <DemoBoard fixture={fixture} density={density} controlsStyle={style} progressLimit={progressLimit} allowCardDrag={allowCardDrag} allowColumnDrag={allowColumnDrag} selectable={selectable} readOnly={readOnly} wipMode={wipMode} counts={counts} metadata={metadata} covers={covers} autoplay={autoplay} />
}
