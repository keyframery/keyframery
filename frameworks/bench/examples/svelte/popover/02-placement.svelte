<script lang="ts">
// Placement
// `side` and `align` choose where it opens. It flips by itself when there isn't room.

import { Popover, PopoverContent, PopoverTrigger } from "$lib/components/keyframery/popover"
</script>

<div class="flex flex-wrap justify-center gap-2">
  {#each (["top", "right", "bottom", "left"] as const) as side (side)}
    <Popover>
      <PopoverTrigger>{side}</PopoverTrigger>
      <PopoverContent side={side} class="text-[13px]">Opened on the {side}.</PopoverContent>
    </Popover>
  {/each}
</div>
