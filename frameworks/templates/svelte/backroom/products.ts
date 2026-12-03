/* The print catalogue and editor, corresponding to React's products.tsx. */
import type { Order } from "./data"

export { default as ProductsPage } from "./products-page.svelte"
export { default as ProductPage } from "./product-page.svelte"

const DAY = 86_400_000

/** Units of each product sold in the last 30 days, not counting cancelled orders. */
export function unitsSold(orders: Order[]) {
  const since = Date.now() - 30 * DAY
  const units = new Map<string, number>()
  for (const order of orders) {
    if (order.status === "cancelled" || Date.parse(order.createdAt) < since) continue
    for (const line of order.lines) units.set(line.productId, (units.get(line.productId) ?? 0) + line.quantity)
  }
  return units
}
