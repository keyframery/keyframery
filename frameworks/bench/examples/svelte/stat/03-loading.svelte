<script lang="ts">
// Loading at its own size
// While `loading`, each part keeps its geometry as a soft block; when it ends the numbers fade back in, one part after another.

import { Switch } from "$lib/components/keyframery/switch"
import { Stat, StatComparison, StatDelta, StatLabel, StatValue } from "$lib/components/keyframery/stat"

let loading = $state(true)

function setLoading(next: typeof loading | ((previous: typeof loading) => typeof loading)) {
  loading = typeof next === "function" ? next(loading) : next
}
</script>

<div class="grid w-full max-w-[280px] gap-4">
  <label class="flex items-center gap-2 text-[13px]">
    <Switch checked={loading} onCheckedChange={setLoading} />
    Loading
  </label>
  <Stat label="Orders" value={1839} formatValue={(v) => v.toLocaleString("en-US")} delta={0.031} loading={loading}>
    <StatLabel />
    <StatValue />
    <StatDelta />
    <StatComparison>vs previous 30 days</StatComparison>
  </Stat>
</div>
