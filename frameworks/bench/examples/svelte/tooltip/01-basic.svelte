<script lang="ts">
// Icon buttons
// A tooltip names a button that only shows an icon. Once one is open, the next opens at once as you move along.

import { Bell, Search, Settings } from "@lucide/svelte"
import { Button } from "$lib/components/keyframery/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/keyframery/tooltip"

const items = [
  { label: "Search", icon: Search },
  { label: "Notifications", icon: Bell },
  { label: "Settings", icon: Settings },
]
</script>

<div class="flex gap-1">
  {#each items as item (item.label)}
    <Tooltip>
      <TooltipTrigger>
        <item.icon></item.icon>
        {#snippet render({ props, children, state })}
          <Button {...props} size="icon" variant="ghost" aria-label={item.label}>
            {@render children?.(state)}
          </Button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>{item.label}</TooltipContent>
    </Tooltip>
  {/each}
</div>
