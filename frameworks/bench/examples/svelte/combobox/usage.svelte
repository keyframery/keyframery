<script lang="ts">
import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxItems,
  ComboboxList,
  ComboboxTrigger,
} from "$lib/components/keyframery/combobox"

const fruits = ["Apple", "Banana", "Cherry"]
</script>

<Combobox items={fruits}>
  <ComboboxControl>
    <ComboboxInput placeholder="Fruit" />
    <ComboboxTrigger aria-label="Show fruit" />
  </ComboboxControl>
  <ComboboxContent>
    <ComboboxList>
      {#snippet children(state)}
        <ComboboxItems items={state.items} />
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
