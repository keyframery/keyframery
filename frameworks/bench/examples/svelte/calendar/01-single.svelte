<script lang="ts">
// One date
// Dates are ISO strings, like `"2026-06-12"`, so they need no conversion to store or send.

import { Calendar, CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious } from "$lib/components/keyframery/calendar"

let date = $state<string | null>(null)

function setDate(next: typeof date | ((previous: typeof date) => typeof date)) {
  date = typeof next === "function" ? next(date) : next
}
</script>

<div class="flex flex-col items-center gap-3">
  <Calendar aria-label="Delivery date" value={date} onValueChange={(value) => setDate(value as string | null)}>
    <CalendarHeader>
      <CalendarPrevious />
      <CalendarHeading />
      <CalendarNext />
    </CalendarHeader>
    <CalendarGrid />
  </Calendar>
  <span class="text-[13px] text-muted-foreground tabular-nums">{date ?? "No date picked"}</span>
</div>
