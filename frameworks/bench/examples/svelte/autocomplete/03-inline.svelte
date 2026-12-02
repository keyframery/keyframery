<script lang="ts">
// Inline completion
// `inlineComplete` fills in the rest of the first match as you type. Press Tab or the right arrow to accept it.

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteControl,
  AutocompleteInput,
  AutocompleteItems,
  AutocompleteList,
} from "$lib/components/keyframery/autocomplete"

const tags = ["design", "design-system", "development", "documentation", "devops"]
</script>

<div class="w-full max-w-[300px]">
  <Autocomplete items={tags} inlineComplete autoHighlight>
    <AutocompleteControl>
      <AutocompleteInput aria-label="Tag" placeholder="Type “de”" />
    </AutocompleteControl>
    <AutocompleteContent>
      <AutocompleteList>
        {#snippet children(state)}
          <AutocompleteItems items={state.items} />
        {/snippet}
      </AutocompleteList>
    </AutocompleteContent>
  </Autocomplete>
</div>
