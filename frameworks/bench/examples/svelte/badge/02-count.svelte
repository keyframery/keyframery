<script lang="ts">
// Count
// Pass `count` and the digits roll to each new number. Past `max` it shows 99+.

import { Badge } from "$lib/components/keyframery/badge"
import { Button } from "$lib/components/keyframery/button"

let count = $state(3)

function setCount(next: typeof count | ((previous: typeof count) => typeof count)) {
  count = typeof next === "function" ? next(count) : next
}
</script>

<div class="flex items-center gap-3">
  <span class="flex items-center gap-2 text-[14px] font-medium">
    Inbox
    <Badge count={count} max={99} />
  </span>
  <Button size="sm" onclick={() => setCount((n) => n + 7)}>Get mail</Button>
  <Button size="sm" variant="ghost" onclick={() => setCount(0)}>Clear</Button>
</div>
