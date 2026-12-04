/* The reviews the shop shows: everything except hidden reviews. */
import type { ReviewState, State } from "./store.svelte"

export const REVIEW_STATE: Record<ReviewState, { label: string }> = {
  published: { label: "Published" },
  needs_reply: { label: "Needs reply" },
  hidden: { label: "Hidden" },
}

export const starsLabel = (n: number) => n === 1 ? "1 star" : `${n} stars`
export const shown = (state: State) => state.reviews.filter((r) => r.status !== "hidden")
