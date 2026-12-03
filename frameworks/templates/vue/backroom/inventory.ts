import type { Finish, Incoming, Product, Size, Variant } from "./data"
import type { StockReason } from "./store"

export { default as InventoryPage } from "./inventory/InventoryPage.vue"

export type Show = "all" | "low" | "out"

export type Row = {
  id: string
  product: Product
  variant: Variant
  title: string
  available: number
  committed: number
  incoming: Incoming[]
  incomingUnits: number
  alertAt: number
  ownAlert: boolean
  level: "ok" | "low" | "out"
}

export const SIZES: Size[] = ["30×40", "50×70", "70×100"]
export const FINISHES: Finish[] = ["Unframed", "Oak frame", "Black frame"]

export const REASONS: { value: StockReason; label: string; field: string; hint: string }[] = [
  { value: "received", label: "Received", field: "Quantity received", hint: "Added to what's there." },
  { value: "damaged", label: "Damaged", field: "Quantity damaged", hint: "Taken off and written off." },
  { value: "correction", label: "Correction", field: "Change by", hint: "Use a minus to take away." },
  { value: "recount", label: "Recount", field: "Counted on the shelf", hint: "Replaces the number in stock." },
]

/** Where stock would land after an adjustment: the same arithmetic as the store's `adjustStock`. */
export function stockAfter(from: number, reason: StockReason, quantity: number) {
  const q = Math.round(quantity)
  return Math.max(0, reason === "received" ? from + Math.abs(q) : reason === "damaged" ? from - Math.abs(q) : reason === "correction" ? from + q : q)
}

/** For the dashboard: a print's stock state, with the way into Inventory. */
export const inventoryLink = (productId?: string, show?: Show) => `/inventory?${new URLSearchParams({ ...(productId ? { product: productId } : {}), ...(show && show !== "all" ? { show } : {}) })}`
