<script lang="ts">
// Basic
// Type the date in the order of the reader's locale. Arrow keys step each part, and the value is an ISO string.

import { DateInput } from "$lib/components/keyframery/date-input"

let date = $state<string | null>("1990-04-23")

function setDate(next: typeof date | ((previous: typeof date) => typeof date)) {
  date = typeof next === "function" ? next(date) : next
}
</script>

<div class="flex flex-col gap-2">
  <span id="dob-label" class="text-[13px] font-medium">Date of birth</span>
  <DateInput aria-labelledby="dob-label" value={date} onValueChange={setDate} />
  <span class="text-[12px] text-muted-foreground tabular-nums">value: {date ?? "null"}</span>
</div>
