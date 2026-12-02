<script lang="ts">
// With a time
// `granularity="minute"` adds hours and minutes. `hourCycle` picks 12 or 24 hours.

import { DateInput } from "$lib/components/keyframery/date-input"
</script>

<div class="flex flex-col gap-2">
  <span id="departs-label" class="text-[13px] font-medium">Departs</span>
  <DateInput aria-labelledby="departs-label" granularity="minute" defaultValue="2026-08-14T07:40" />
</div>
