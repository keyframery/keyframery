<script lang="ts">
// On and off
// A button that stays pressed. `ToggleIcon` animates the icon as it turns on.

import { Pin, Star } from "@lucide/svelte"
import { Toggle, ToggleIcon } from "$lib/components/keyframery/toggle"
</script>

<div class="flex gap-2">
  <Toggle defaultPressed>
    <ToggleIcon>
      <Pin />
    </ToggleIcon>
    Pinned
  </Toggle>
  <Toggle size="icon" aria-label="Favourite">
    <ToggleIcon>
      <Star />
    </ToggleIcon>
  </Toggle>
</div>
