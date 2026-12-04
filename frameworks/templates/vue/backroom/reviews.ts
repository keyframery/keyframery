import type { ReviewState, State } from "./store"

export { default as ReviewBadge } from "./reviews/ReviewBadge.vue"
export { default as Stars } from "./reviews/Stars.vue"
export { default as ReviewsPage } from "./reviews/ReviewsPage.vue"
export { default as ReviewPage } from "./reviews/ReviewPage.vue"

export const REVIEW_STATE: Record<ReviewState, { label: string }> = {
  published: { label: "Published" },
  needs_reply: { label: "Needs reply" },
  hidden: { label: "Hidden" },
}

export const starsLabel = (n: number) => (n === 1 ? "1 star" : `${n} stars`)

/** The reviews the shop shows: everything not hidden. */
export const shown = (state: State) => state.reviews.filter((r) => r.status !== "hidden")
