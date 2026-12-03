import type { KanbanValue } from "@/components/keyframery/kanban"
import { ArrowUpRight, Circle, CircleCheck, CircleDot } from "@lucide/vue"

export type Fixture = "release" | "triage" | "save" | "details" | "large" | "fulfilment"
export type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }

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

export const row = "flex min-w-0 items-center gap-2"
export const smallKey = "h-7 w-7 shrink-0 px-0 text-muted-foreground"
export const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
export const metadata: Record<string, { label: string; owner: string; date?: string }> = {}
export const statusIcon: Record<string, typeof Circle> = { ready: Circle, progress: CircleDot, review: ArrowUpRight, shipped: CircleCheck }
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
