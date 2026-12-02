<script lang="ts">
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "$lib/components/keyframery/context-menu"
</script>

<ContextMenu>
  <ContextMenuTrigger>Right-click here</ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem value="copy">Copy</ContextMenuItem>
    <ContextMenuItem value="paste">Paste</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>
