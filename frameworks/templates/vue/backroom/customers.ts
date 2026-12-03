import type { Customer, Order } from "./data"

export { default as CustomersPage } from "./customers/CustomersPage.vue"
export { default as CustomerPage } from "./customers/CustomerPage.vue"

export type Row = Customer & { orderCount: number; spent: number; last?: string; kind: "Retail" | "Wholesale" }

/** What a customer has bought: kept orders, net of refunds. */
export function historyOf(orders: Order[], customerId: string) {
  const mine = orders.filter((o) => o.customerId === customerId).sort((a, b) => b.number - a.number)
  const kept = mine.filter((o) => o.status !== "cancelled")
  const spent = kept.reduce((sum, o) => sum + o.total - o.refunded, 0)
  return { orders: mine, count: kept.length, spent, average: kept.length ? Math.round(spent / kept.length) : 0, last: mine[0]?.createdAt }
}
