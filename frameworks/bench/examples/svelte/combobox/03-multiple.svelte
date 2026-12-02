<script lang="ts">
// Several values
// `multiple` keeps the list open and shows each pick as a chip. Backspace removes the last one.

import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxItems,
  ComboboxList,
  ComboboxValue,
} from "$lib/components/keyframery/combobox"

const skills = ["React", "TypeScript", "CSS", "Node.js", "Design systems", "Accessibility", "Testing"]
</script>

<div class="w-full max-w-[340px]">
  <Combobox items={skills} multiple defaultValue={["React", "CSS"]}>
    <ComboboxControl>
      <ComboboxChips>
        <ComboboxValue>
          {#snippet children(state)}
            {#each (state.value as string[]) as skill (skill)}
              <ComboboxChip value={skill}>
                {skill}
                <ComboboxChipRemove aria-label={`Remove ${skill}`} />
              </ComboboxChip>
            {/each}
          {/snippet}
        </ComboboxValue>
        <ComboboxInput aria-label="Skills" placeholder="Add a skill" />
      </ComboboxChips>
    </ComboboxControl>
    <ComboboxContent>
      <ComboboxList>
        {#snippet children(state)}
          <ComboboxItems items={state.items} />
        {/snippet}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</div>
