<script lang="ts">
// Basic
// The bar eases to each new value, and the number rolls with it.

import { Button } from "$lib/components/keyframery/button"
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "$lib/components/keyframery/progress"

let value = $state(30)

function setValue(next: typeof value | ((previous: typeof value) => typeof value)) {
  value = typeof next === "function" ? next(value) : next
}
</script>

<div class="flex w-full max-w-[300px] flex-col gap-3">
  <Progress value={value}>
    <ProgressLabel>Uploading photos</ProgressLabel>
    <ProgressValue />
    <ProgressTrack>
      <ProgressIndicator />
    </ProgressTrack>
  </Progress>
  <Button size="sm" class="self-start" onclick={() => setValue(value >= 100 ? 0 : value + 25)}>{value >= 100 ? "Start again" : "Add 25%"}</Button>
</div>
