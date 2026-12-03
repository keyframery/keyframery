import type { KanbanValue } from "$lib/components/keyframery/kanban"
import type { IconName } from "./icons"

export type Fixture = "release" | "triage" | "save" | "details" | "large" | "fulfilment"
export type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }
export const emptyDetail: Detail = { label: "", due: "", attachment: "", checked: false, comments: [] }
export const smallKey = "h-7 w-7 shrink-0 px-0 text-muted-foreground"
export const row = "flex min-w-0 items-center gap-2"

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

export const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
export const metadataById: Record<string, { label: string; owner: string; date?: string }> = {}
export const statusIcon: Record<string, IconName> = { ready: "Circle", progress: "CircleDot", review: "ArrowUpRight", shipped: "CircleCheck" }
export const releaseValue: KanbanValue = { columnOrder: [], columns: {}, cards: {}, cardOrder: {} }
for (const [id, title, cards] of checkout) {
  releaseValue.columnOrder.push(id)
  releaseValue.columns[id] = { id, title, wipLimit: id === "progress" || id === "review" ? 3 : undefined }
  releaseValue.cardOrder[id] = cards.map(([id, title, label, owner, date]) => {
    releaseValue.cards[id] = { id, title }
    metadataById[id] = { label, owner, date }
    return id
  })
}

export const fulfilmentValue: KanbanValue = {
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

export function readFixture(value: string | null): Fixture {
  switch (value) {
    case "triage": case "save": case "details": case "large": case "fulfilment": return value
    default: return "release"
  }
}
