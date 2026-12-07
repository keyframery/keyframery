<script lang="ts">
  import { Ellipsis, FolderInput, Pencil, Share2, Trash2 } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"

  import type { WorkspaceFile } from "./data"
  import type { FileOperation } from "./files-kit"
  import { useFilesText } from "./files-strings"
  import { icon } from "./kit"

  let { file, onAction, includeShare = true }: {
    file: WorkspaceFile; onAction: (operation: FileOperation) => void; includeShare?: boolean
  } = $props()
  const f = useFilesText()
</script>

<Menu>
  <MenuTrigger aria-label={`${f("File actions")} · ${file.name}`}>
    {#snippet render({ props })}<Button {...props} variant="ghost" size="icon-sm"><Ellipsis {...icon} /></Button>{/snippet}
  </MenuTrigger>
  <MenuContent align="end">
    <MenuItem onclick={() => onAction("rename")}><Pencil {...icon} />{f("Rename")}</MenuItem>
    <MenuItem onclick={() => onAction("move")}><FolderInput {...icon} />{f("Move")}</MenuItem>
    {#if includeShare}<MenuItem onclick={() => onAction("share")}><Share2 {...icon} />{f("Share")}</MenuItem>{/if}
    <MenuItem class="text-destructive" onclick={() => onAction("delete")}><Trash2 {...icon} />{f("Delete")}</MenuItem>
  </MenuContent>
</Menu>
