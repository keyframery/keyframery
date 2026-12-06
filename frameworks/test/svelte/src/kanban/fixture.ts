import { capacityReason, type KanbanOptions, type KanbanState, type KanbanValue } from "$lib/components/keyframery/kanban"

export type Fixture = "release" | "triage" | "save" | "details" | "large" | "fulfilment"
export type Detail = { label: string; due: string; attachment: string; checked: boolean; comments: string[] }
export const ghost = "bg-none! shadow-none! hover:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]! hover:text-foreground data-open:bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]! data-open:text-foreground"
export const smallKey = `h-7 w-7 shrink-0 px-0 text-muted-foreground ${ghost}`
export const headerGhost = `text-muted-foreground ${ghost}`
export const row = "flex min-w-0 items-center gap-2"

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

export const owners: Record<string, string> = { AG: "Amara Gill", JL: "Jules Lee", MR: "Mina Rao", SN: "Sam Nordin" }
export const metadataById: Record<string, { label: string; owner: string; date?: string }> = {}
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

export function readFixture(value: string | null): Fixture {
  switch (value) {
    case "triage": case "save": case "details": case "large": case "fulfilment": return value
    default: return "release"
  }
}

export const sameFields = (a: readonly unknown[], b: readonly unknown[]) => a.every((field, i) => Object.is(field, b[i]))
export const writable = (state: KanbanState) => !state.readOnly && !state.disabled && state.saveState.status !== "saving"
export const labelNames = ["Cart", "Delivery", "Payments", "Receipts", "Taxes"]
export const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" })
export const checkoutToday = "2026-12-05"
export const detailFor = (id: string): Detail => ({
  label: metadataById[id]?.label ?? "", due: metadataById[id]?.date ?? "", attachment: "", checked: false, comments: [],
})

const avatarHues = [263, 185, 228, 310, 28, 150, 63, 350]
export function assigneeHue(name: string) {
  let hash = 2166136261
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619)
  return avatarHues[(hash >>> 0) % avatarHues.length]
}

export function destinationOptions(value: KanbanValue, ids: string[], mode: NonNullable<KanbanOptions["wipMode"]>, omit?: string) {
  return value.columnOrder.filter((id) => id !== omit).map((id) => {
    const column = value.columns[id]
    const order = value.cardOrder[id]
    const count = order.length
    const limit = column.wipLimit
    const arriving = ids.filter((card) => !order.includes(card)).length
    const projected = count + arriving
    const disabled = Boolean(capacityReason(value, id, arriving, mode))
    const tally = limit === undefined ? count : `${count} / ${limit}`
    return { id, title: `${column.title} · ${tally}${disabled ? " · Full" : ""}`, disabled, projected, limit }
  })
}
