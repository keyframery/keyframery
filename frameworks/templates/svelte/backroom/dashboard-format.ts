import { day } from "./format"
import type { Period } from "./store.svelte"

export const bucketLabel = (period: Period, from: number) => (period === 90 ? `Week of ${day(from)}` : day(from))
