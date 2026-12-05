import { capacityReason, type KanbanState, type KanbanValue } from "@/components/keyframery/kanban"

export type Fixture = "release" | "triage" | "save" | "details" | "large" | "fulfilment"
export type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }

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

export const row = "flex min-w-0 items-center gap-2"
export const ghost = "bg-none! shadow-none! hover:bg-accent data-open:bg-accent"
export const smallKey = `h-7 w-7 shrink-0 px-0 text-muted-foreground ${ghost}`
export const headerGhost = `text-muted-foreground ${ghost}`
export const panel = "grid gap-4"
export function sameFields<T extends object>(a: T, b: T) {
  return (Object.keys(a) as (keyof T)[]).every(key => Object.is(a[key], b[key]))
}
export const writable = (state: KanbanState) => !state.readOnly && !state.disabled && state.saveState.status !== "saving"
export const labelNames = ["Cart", "Delivery", "Payments", "Receipts", "Taxes"]
export const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
export const checkoutToday = "2026-12-05"

const avatarHues = [263, 185, 228, 310, 28, 150, 63, 350]
export function assigneeHue(name: string) {
  let hash = 2166136261
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619)
  return avatarHues[(hash >>> 0) % avatarHues.length]
}

export function destinationOptions(value: KanbanValue, ids: string[], mode: KanbanState["wipMode"], omit?: string) {
  return value.columnOrder.filter(id => id !== omit).map((id) => {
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

export function detailFor(id: string): Detail {
  const source = metadata[id]
  return { label: source?.label ?? "", due: source?.date ?? "", attachment: "", checked: false, comments: [] }
}
export const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
export const metadata: Record<string, { label: string; owner: string; date?: string }> = {}
export const release: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
for (const [id, title, cards] of checkout) {
  release.columnOrder.push(id)
  release.columns[id] = { id, title, wipLimit: id === "progress" || id === "review" ? 3 : undefined }
  release.cardOrder[id] = cards.map(([key, title, label, owner, date]) => {
    release.cards[key] = { id: key, title }
    metadata[key] = { label, owner, date }
    return key
  })
}

export const fulfilment: KanbanValue = {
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
