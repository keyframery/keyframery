<script lang="ts">
// Dismissible
// `AlertClose` dismisses it: the alert fades and folds its height away, so the page closes up. Control it with `open` and `onOpenChange`.

import { Info } from "@lucide/svelte"
import { Alert, AlertClose, AlertDescription, AlertTitle } from "$lib/components/keyframery/alert"
import { Button } from "$lib/components/keyframery/button"

let open = $state(true)

function setOpen(next: typeof open | ((previous: typeof open) => typeof open)) {
  open = typeof next === "function" ? next(open) : next
}
</script>

<div class="flex w-full max-w-[420px] flex-col gap-3">
  <Alert open={open} onOpenChange={setOpen}>
    <Info />
    <AlertTitle>New: split the bill</AlertTitle>
    <AlertDescription>Everyone at the table can now pay their own share from the receipt.</AlertDescription>
    <AlertClose />
  </Alert>
  {#if !open}
    <Button size="sm" class="self-start" onclick={() => setOpen(true)}>Show again</Button>
  {/if}
</div>
