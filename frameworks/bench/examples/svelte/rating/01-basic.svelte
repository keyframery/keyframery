<script lang="ts">
// Basic
// Click a star, or use the arrow keys. Screen readers hear “3 stars”.

import { Rating } from "$lib/components/keyframery/rating"

const words = ["Poor", "Fair", "Good", "Great", "Perfect"]

let score = $state<number | null>(null)

function setScore(next: typeof score | ((previous: typeof score) => typeof score)) {
  score = typeof next === "function" ? next(score) : next
}
</script>

<div class="flex items-center gap-3">
  <Rating aria-label="Your rating" value={score} onValueChange={setScore} />
  <span class="text-[13px] text-muted-foreground">{score ? words[score - 1] : "Tap a star"}</span>
</div>
