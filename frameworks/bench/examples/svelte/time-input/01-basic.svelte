<script lang="ts">
// Basic
// Type the hours and minutes, or step them with the arrow keys. The value is `"HH:mm"`.

import { TimeInput } from "$lib/components/keyframery/time-input"

let time = $state<string | null>("08:30")

function setTime(next: typeof time | ((previous: typeof time) => typeof time)) {
  time = typeof next === "function" ? next(time) : next
}
</script>

<div class="flex flex-col gap-2">
  <TimeInput aria-label="Alarm" value={time} onValueChange={setTime} />
  <span class="text-[12px] text-muted-foreground tabular-nums">value: {time ?? "null"}</span>
</div>
