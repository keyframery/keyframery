<script lang="ts">
// Groups and details
// Group items under labels. Pass `items` so the trigger shows each value's label, and anything else in a row stays in the list.

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "$lib/components/keyframery/select"

const zones = [
  { label: "Europe", items: [["london", "London", "GMT+1"], ["paris", "Paris", "GMT+2"]] },
  { label: "Asia", items: [["dubai", "Dubai", "GMT+4"], ["tokyo", "Tokyo", "GMT+9"]] },
]

const items = zones.flatMap((zone) => zone.items.map(([value, label]) => ({ value, label })))
</script>

<Select defaultValue="london" items={items}>
  <SelectTrigger aria-label="Time zone" class="w-[220px]">
    <SelectValue />
  </SelectTrigger>
  <SelectContent class="w-60">
    {#each zones as zone, i (zone.label)}
      <SelectGroup>
        {#if i > 0}
          <SelectSeparator />
        {/if}
        <SelectGroupLabel>{zone.label}</SelectGroupLabel>
        {#each zone.items as [value, city, offset] (value)}
          <SelectItem value={value}>
            <SelectItemText>{city}</SelectItemText>
            <span class="text-[12px] text-muted-foreground tabular-nums">{offset}</span>
            <SelectItemIndicator />
          </SelectItem>
        {/each}
      </SelectGroup>
    {/each}
  </SelectContent>
</Select>
