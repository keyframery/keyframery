import { computed } from "vue"
import { useStore } from "../store"

const DAY = 86_400_000

/** Units of each product sold in the last 30 days, not counting cancelled orders. */
export function useUnitsSold() {
  const { state } = useStore()
  return computed(() => {
    const since = Date.now() - 30 * DAY
    const units = new Map<string, number>()
    for (const o of state.orders) {
      if (o.status === "cancelled" || Date.parse(o.createdAt) < since) continue
      for (const line of o.lines) units.set(line.productId, (units.get(line.productId) ?? 0) + line.quantity)
    }
    return units
  })
}
