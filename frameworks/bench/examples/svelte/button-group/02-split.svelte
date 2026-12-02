<script lang="ts">
// Split button
// A main action and a menu of the others share one key. `ButtonGroupSeparator` draws the line between them.

import { ChevronDown } from "@lucide/svelte"
import { Button } from "$lib/components/keyframery/button"
import { ButtonGroup, ButtonGroupSeparator } from "$lib/components/keyframery/button-group"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
</script>

<ButtonGroup aria-label="Publish">
  <Button variant="primary">Publish now</Button>
  <ButtonGroupSeparator class="bg-primary-foreground/25" />
  <Menu>
    <MenuTrigger>
      <ChevronDown />
      {#snippet render({ props, children, state })}
        <Button {...props} variant="primary" size="icon" aria-label="More ways to publish">
          {@render children?.(state)}
        </Button>
      {/snippet}
    </MenuTrigger>
    <MenuContent align="end" class="w-52">
      <MenuItem value="schedule">Schedule for later</MenuItem>
      <MenuItem value="draft">Save as draft</MenuItem>
      <MenuItem value="preview">Share a preview link</MenuItem>
    </MenuContent>
  </Menu>
</ButtonGroup>
