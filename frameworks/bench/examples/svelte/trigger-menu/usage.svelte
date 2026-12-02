<script lang="ts">
import { TriggerMenu, TriggerMenuContent, TriggerMenuInput, TriggerMenuItems, TriggerMenuList } from "$lib/components/keyframery/trigger-menu"

const people = [{ value: "maya", label: "Maya Chen" }]
</script>

<TriggerMenu triggers={[{ char: "@", items: people }]}>
  <TriggerMenuInput aria-label="Message" />
  <TriggerMenuContent>
    <TriggerMenuList>
      {#snippet children(state)}
        <TriggerMenuItems items={state.items} />
      {/snippet}
    </TriggerMenuList>
  </TriggerMenuContent>
</TriggerMenu>
