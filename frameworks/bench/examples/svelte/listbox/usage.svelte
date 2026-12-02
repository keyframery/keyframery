<script lang="ts">
import { Listbox, ListboxItem, ListboxItemIndicator } from "$lib/components/keyframery/listbox"
</script>

<Listbox aria-label="Size" defaultValue="m">
  <ListboxItem value="s">
    Small
    <ListboxItemIndicator />
  </ListboxItem>
  <ListboxItem value="m">
    Medium
    <ListboxItemIndicator />
  </ListboxItem>
</Listbox>
