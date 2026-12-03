/* The dashboard: how the store is doing over a period (7, 30 or 90 days) against the period
   before. Every number comes from the store's orders through the selectors in store.ts, so a
   refund or a cancelled order on another page shows here at once. */
export { default as Dashboard } from "./dashboard/Dashboard.vue"
export { default as OrderStatusBadges } from "./dashboard/OrderStatusBadges.vue"
