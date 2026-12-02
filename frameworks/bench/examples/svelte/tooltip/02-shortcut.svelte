<script lang="ts">
// With a shortcut
// `shortcut` on the tooltip shows the keys with `TooltipShortcut` and presses the trigger when they're pressed.

import { Button } from "$lib/components/keyframery/button"
import { Tooltip, TooltipArrow, TooltipContent, TooltipShortcut, TooltipTrigger } from "$lib/components/keyframery/tooltip"
</script>

<Tooltip shortcut="mod+s">
  <TooltipTrigger>
    Save
    {#snippet render({ props, children, state })}
      <Button {...props}>
        {@render children?.(state)}
      </Button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent>
    <TooltipArrow />
    Save the draft
    <TooltipShortcut />
  </TooltipContent>
</Tooltip>
