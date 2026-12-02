<script lang="ts">
// Group with select all
// In a `CheckboxGroup` with `allValues`, a checkbox marked `parent` checks them all. It shows a dash when only some are.

import { Checkbox, CheckboxGroup } from "$lib/components/keyframery/checkbox"

const toppings = [
  { value: "cheese", label: "Extra cheese" },
  { value: "mushrooms", label: "Mushrooms" },
  { value: "olives", label: "Olives" },
]
</script>

<CheckboxGroup aria-label="Toppings" defaultValue={["cheese"]} allValues={toppings.map((t) => t.value)} class="text-[13px]">
  <label class="flex items-center gap-2.5 font-medium">
    <Checkbox parent />
    All toppings
  </label>
  {#each toppings as t (t.value)}
    <label class="flex items-center gap-2.5 pl-6">
      <Checkbox value={t.value} />
      {t.label}
    </label>
  {/each}
</CheckboxGroup>
