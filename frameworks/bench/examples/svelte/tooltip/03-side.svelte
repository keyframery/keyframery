<script lang="ts">
// Placement
// `side` picks where it appears. It flips when there isn't room.

import { Button } from "$lib/components/keyframery/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/keyframery/tooltip"
</script>

<div class="flex flex-wrap justify-center gap-2">
  {#each (["top", "right", "bottom", "left"] as const) as side (side)}
    <Tooltip delay={200}>
      <TooltipTrigger>
        {side}
        {#snippet render({ props, children, state })}
          <Button {...props} size="sm">
            {@render children?.(state)}
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent side={side}>On the {side}</TooltipContent>
    </Tooltip>
  {/each}
</div>
