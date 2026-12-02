<script lang="ts">
// Controlled
// Pass `open` and `onOpenChange` to open it from elsewhere.

import { Button } from "$lib/components/keyframery/button"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "$lib/components/keyframery/collapsible"

let open = $state(false)

function setOpen(next: typeof open | ((previous: typeof open) => typeof open)) {
  open = typeof next === "function" ? next(open) : next
}
</script>

<div class="flex w-full max-w-[360px] flex-col items-start gap-3">
  <Button size="sm" onclick={() => setOpen(!open)}>{open ? "Close" : "Open"} from outside</Button>
  <Collapsible open={open} onOpenChange={setOpen} class="w-full">
    <CollapsibleTrigger>Advanced settings</CollapsibleTrigger>
    <CollapsiblePanel>
      <p class="pt-2 text-[13px] text-muted-foreground">Proxy, cache size and logging live here.</p>
    </CollapsiblePanel>
  </Collapsible>
</div>
