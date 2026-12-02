<script lang="ts">
// Controlled
// Pass `open` and `onOpenChange` to own the state. Streaming starting and ending still asks for a change through `onOpenChange`, so the automatic open and close keep working.

import { Reasoning, ReasoningContent, ReasoningTrigger } from "$lib/components/keyframery/reasoning"

let open = $state(false)

function setOpen(next: typeof open | ((previous: typeof open) => typeof open)) {
  open = typeof next === "function" ? next(open) : next
}
</script>

<div class="flex max-w-[380px] flex-col gap-3">
  <Reasoning duration={9} open={open} onOpenChange={setOpen}>
    <ReasoningTrigger />
    <ReasoningContent text={"Friday is the only day with seats on both legs, and it is €40 cheaper than Thursday."} />
  </Reasoning>
  <p class="text-[12px] text-muted-foreground">The thinking is {open ? "showing" : "hidden"}.</p>
</div>
