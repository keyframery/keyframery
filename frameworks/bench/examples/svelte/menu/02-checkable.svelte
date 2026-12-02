<script lang="ts">
// Checkbox and radio items
// They stay open when chosen, so several settings can change in one visit.

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "$lib/components/keyframery/menu"
</script>

<Menu>
  <MenuTrigger>View</MenuTrigger>
  <MenuContent class="w-52">
    <MenuCheckboxItem value="sidebar" defaultChecked>
      Show sidebar
      <MenuItemIndicator />
    </MenuCheckboxItem>
    <MenuCheckboxItem value="minimap">
      Show minimap
      <MenuItemIndicator />
    </MenuCheckboxItem>
    <MenuSeparator />
    <MenuGroup>
      <MenuGroupLabel>Sort by</MenuGroupLabel>
      <MenuRadioGroup defaultValue="name">
        <MenuRadioItem value="name">
          Name
          <MenuItemIndicator />
        </MenuRadioItem>
        <MenuRadioItem value="date">
          Date modified
          <MenuItemIndicator />
        </MenuRadioItem>
        <MenuRadioItem value="size">
          Size
          <MenuItemIndicator />
        </MenuRadioItem>
      </MenuRadioGroup>
    </MenuGroup>
  </MenuContent>
</Menu>
