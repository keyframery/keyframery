<script lang="ts">
// Icons and a clear button
// Put an icon in the control and `AutocompleteClear` after the input. `openOnFocus` shows the list before typing.

import { MapPin, Search } from "@lucide/svelte"
import {
  Autocomplete,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteControl,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIcon,
  AutocompleteItemText,
  AutocompleteList,
} from "$lib/components/keyframery/autocomplete"

const places = ["Covent Garden", "Camden Market", "Borough Market", "Greenwich Park", "Hampstead Heath"]
</script>

<div class="w-full max-w-[300px]">
  <Autocomplete items={places} openOnFocus autoHighlight>
    <AutocompleteControl>
      <Search />
      <AutocompleteInput type="search" aria-label="Search places" placeholder="Search places" />
      <AutocompleteClear aria-label="Clear" />
    </AutocompleteControl>
    <AutocompleteContent>
      <AutocompleteList>
        {#snippet children(state)}
          {#each (state.items as string[]) as place (place)}
            <AutocompleteItem value={place}>
              <AutocompleteItemIcon>
                <MapPin />
              </AutocompleteItemIcon>
              <AutocompleteItemText />
            </AutocompleteItem>
          {/each}
        {/snippet}
      </AutocompleteList>
    </AutocompleteContent>
  </Autocomplete>
</div>
