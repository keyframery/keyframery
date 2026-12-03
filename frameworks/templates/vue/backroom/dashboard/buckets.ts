import { day } from "../format"
import type { Period } from "../store"

export const bucketLabel = (period: Period, from: number) => (period === 90 ? `Week of ${day(from)}` : day(from))

export function formatBucket(period: Period, category: string, index: number, length: number) {
  if (period === 30) return index % 5 === 0 || index === length - 1 ? category : ""
  return period === 90 ? category.replace("Week of ", "") : category
}
