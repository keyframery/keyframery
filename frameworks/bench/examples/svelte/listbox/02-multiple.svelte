<script lang="ts">
// Several choices
// `multiple` toggles items. Shift and arrow keys extend the selection.

import { Listbox, ListboxItem, ListboxItemIndicator } from "$lib/components/keyframery/listbox"

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

let picked = $state.raw<string[]>(["Monday", "Thursday"])

function setPicked(next: typeof picked | ((previous: typeof picked) => typeof picked)) {
  picked = typeof next === "function" ? next(picked) : next
}
</script>

<div class="flex w-full max-w-[220px] flex-col gap-2">
  <Listbox aria-label="Office days" multiple value={picked} onValueChange={setPicked}>
    {#each days as day (day)}
      <ListboxItem value={day}>
        {day}
        <ListboxItemIndicator />
      </ListboxItem>
    {/each}
  </Listbox>
  <span class="text-[12px] text-muted-foreground">{picked.length} days a week</span>
</div>
