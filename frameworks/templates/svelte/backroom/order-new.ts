import type { Channel } from "./data"

export const STEPS = [
  { value: "customer", label: "Customer" },
  { value: "items", label: "Prints" },
  { value: "shipping", label: "Shipping" },
  { value: "review", label: "Review" },
]

export type Ship = "standard" | "collect"

/** Shipping as the shop charges it: wholesale goes by insured courier, retail is free from €150. */
export function shippingFor(country: string, subtotal: number, channel: Channel, ship: Ship) {
  if (ship === "collect") return { cost: 0, method: "Collected from the studio" }
  if (channel === "wholesale") return { cost: 1800, method: "Courier, insured" }
  if (subtotal >= 15000) return { cost: 0, method: country === "Ireland" ? "An Post, tracked (free)" : "DHL Express (free)" }
  return country === "Ireland" ? { cost: 600, method: "An Post, tracked" } : { cost: 1200, method: "DHL Express" }
}

export { default as NewOrderPage } from "./new-order-page.svelte"
