<script lang="ts">
// Changing the ratio
// A new `ratio` is reached on a spring, so the frame reshapes instead of snapping.

import { AspectRatio, AspectRatioImage } from "$lib/components/keyframery/aspect-ratio"
import { Button } from "$lib/components/keyframery/button"

const ratios = [
  { label: "Wide", value: 16 / 9 },
  { label: "Photo", value: 4 / 3 },
  { label: "Square", value: 1 },
]

let ratio = $state(16 / 9)

function setRatio(next: typeof ratio | ((previous: typeof ratio) => typeof ratio)) {
  ratio = typeof next === "function" ? next(ratio) : next
}
</script>

<div class="flex w-full max-w-[360px] flex-col gap-3">
  <AspectRatio ratio={ratio}>
    <AspectRatioImage src="/demo/walk-18.jpg" alt="A path through the woods" />
  </AspectRatio>
  <div class="flex gap-2">
    {#each ratios as r (r.label)}
      <Button size="sm" variant={r.value === ratio ? "primary" : "default"} onclick={() => setRatio(r.value)}>{r.label}</Button>
    {/each}
  </div>
</div>
