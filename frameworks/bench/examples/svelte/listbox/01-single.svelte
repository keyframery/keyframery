<script lang="ts">
// One choice
// An always-open list. Arrow keys move and select, and typing jumps to an item.

import { Listbox, ListboxItem, ListboxItemIndicator } from "$lib/components/keyframery/listbox"

const plans = ["Free", "Pro", "Team", "Enterprise"]
</script>

<Listbox aria-label="Plan" defaultValue="Pro" class="w-full max-w-[220px]">
  {#each plans as plan (plan)}
    <ListboxItem value={plan}>
      {plan}
      <ListboxItemIndicator />
    </ListboxItem>
  {/each}
</Listbox>
