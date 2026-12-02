<script lang="ts">
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteControl,
  AutocompleteInput,
  AutocompleteItems,
  AutocompleteList,
} from "$lib/components/keyframery/autocomplete"

const cities = ["Amsterdam", "Berlin", "Lisbon"]
</script>

<Autocomplete items={cities}>
  <AutocompleteControl>
    <AutocompleteInput placeholder="City" />
  </AutocompleteControl>
  <AutocompleteContent>
    <AutocompleteList>
      {#snippet children(state)}
        <AutocompleteItems items={state.items} />
      {/snippet}
    </AutocompleteList>
  </AutocompleteContent>
</Autocomplete>
