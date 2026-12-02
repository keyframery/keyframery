<script lang="ts">
// Groups
// `ListboxGroup` and `ListboxGroupLabel` split a long list into sections.

import { Listbox, ListboxGroup, ListboxGroupLabel, ListboxItem, ListboxItemIndicator, ListboxSeparator } from "$lib/components/keyframery/listbox"
</script>

<Listbox aria-label="Font" defaultValue="Inter" class="w-full max-w-[220px]">
  <ListboxGroup>
    <ListboxGroupLabel>Sans serif</ListboxGroupLabel>
    {#each ["Inter", "Helvetica"] as font (font)}
      <ListboxItem value={font}>
        {font}
        <ListboxItemIndicator />
      </ListboxItem>
    {/each}
  </ListboxGroup>
  <ListboxSeparator />
  <ListboxGroup>
    <ListboxGroupLabel>Serif</ListboxGroupLabel>
    {#each ["Georgia", "Garamond"] as font (font)}
      <ListboxItem value={font}>
        {font}
        <ListboxItemIndicator />
      </ListboxItem>
    {/each}
  </ListboxGroup>
</Listbox>
