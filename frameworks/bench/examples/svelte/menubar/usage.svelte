<script lang="ts">
import { Menu, Menubar, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menubar"
</script>

<Menubar aria-label="App">
  <Menu>
    <MenuTrigger>File</MenuTrigger>
    <MenuContent>
      <MenuItem value="new">New</MenuItem>
    </MenuContent>
  </Menu>
</Menubar>
