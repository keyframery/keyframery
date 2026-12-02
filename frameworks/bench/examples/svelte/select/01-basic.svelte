<script lang="ts">
// Basic
// With a label, a placeholder and a check on the chosen item.

import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectLabel, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

const fruits = ["Apple", "Banana", "Blueberry", "Grapes", "Pineapple"]
</script>

<div class="w-full max-w-[220px]">
  <Select placeholder="Pick a fruit">
    <SelectLabel>Fruit</SelectLabel>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {#each fruits as fruit (fruit)}
        <SelectItem value={fruit}>
          <SelectItemText>{fruit}</SelectItemText>
          <SelectItemIndicator />
        </SelectItem>
      {/each}
    </SelectContent>
  </Select>
</div>
