<script lang="ts">
// Basic
// One choice from a few. The key glides to the one you pick.

import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

const prices = { monthly: "£9 a month", yearly: "£90 a year" }

let period = $state<keyof typeof prices>("yearly")

function setPeriod(next: typeof period | ((previous: typeof period) => typeof period)) {
  period = typeof next === "function" ? next(period) : next
}
</script>

<div class="flex flex-col items-center gap-3">
  <SegmentedControl aria-label="Billing" value={period} onValueChange={(v) => v && setPeriod(v as keyof typeof prices)}>
    <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
    <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
  </SegmentedControl>
  <span class="text-[14px] font-medium">{prices[period]}</span>
</div>
