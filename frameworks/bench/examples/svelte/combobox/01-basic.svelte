<script lang="ts">
// Basic
// Type to filter, then pick one. Unlike an autocomplete, the value must be one of the items.

import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItems,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from "$lib/components/keyframery/combobox"

const timezones = ["London", "Lisbon", "Paris", "Berlin", "Athens", "Dubai", "Mumbai", "Singapore", "Tokyo", "Sydney"]
</script>

<div class="flex w-full max-w-[280px] flex-col gap-2">
  <Combobox items={timezones} defaultValue="London">
    <ComboboxLabel>Time zone</ComboboxLabel>
    <ComboboxControl>
      <ComboboxInput placeholder="Search cities…" />
      <ComboboxTrigger aria-label="Show time zones" />
    </ComboboxControl>
    <ComboboxContent>
      <ComboboxEmpty>No cities match.</ComboboxEmpty>
      <ComboboxList>
        {#snippet children(state)}
          <ComboboxItems items={state.items} />
        {/snippet}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</div>
