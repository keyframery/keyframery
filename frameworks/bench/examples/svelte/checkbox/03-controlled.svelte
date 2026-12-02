<script lang="ts">
// Controlled
// Pass `checked` and `onCheckedChange` to keep it in your own state.

import { Checkbox } from "$lib/components/keyframery/checkbox"

let agreed = $state(false)

function setAgreed(next: typeof agreed | ((previous: typeof agreed) => typeof agreed)) {
  agreed = typeof next === "function" ? next(agreed) : next
}
</script>

<div class="flex flex-col items-start gap-2 text-[13px]">
  <label class="flex items-center gap-2.5">
    <Checkbox checked={agreed} onCheckedChange={(checked) => setAgreed(checked === true)} />
    I've read the terms
  </label>
  <span class="text-muted-foreground">{agreed ? "Thanks, you can continue." : "Tick the box to continue."}</span>
</div>
