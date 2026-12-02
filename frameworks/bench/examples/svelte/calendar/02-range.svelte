<script lang="ts">
// Range
// `mode="range"` picks a start and an end. `minDays` and `maxDays` limit how long it can be.

import { Calendar } from "$lib/components/keyframery/calendar"
</script>

<Calendar mode="range" defaultMonth="2026-07-01" defaultValue={["2026-07-08", "2026-07-12"]} minDays={2} aria-label="Stay" />
