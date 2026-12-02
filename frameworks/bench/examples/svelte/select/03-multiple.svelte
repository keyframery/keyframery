<script lang="ts">
// Several values
// `multiple` keeps it open while you pick. The trigger lists the choices, and `maxLabels` shortens a long list to “and 2 more”.

import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
</script>

  <!-- Register the same options up front so UI SDK can resolve labels without mounting a hidden list. -->
  <Select multiple defaultValue={["Monday", "Wednesday"]} placeholder="Choose days" items={days}>
  <SelectTrigger aria-label="Days" class="w-[260px]">
    <SelectValue maxLabels={2} />
  </SelectTrigger>
  <SelectContent>
    {#each days as day (day)}
      <SelectItem value={day}>
        <SelectItemText>{day}</SelectItemText>
        <SelectItemIndicator />
      </SelectItem>
    {/each}
  </SelectContent>
</Select>
