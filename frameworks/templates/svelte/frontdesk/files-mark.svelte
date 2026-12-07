<script lang="ts">
  import { FolderClosed } from "@lucide/svelte"

  import type { WorkspaceFile } from "./data"
  import { mimeInfo } from "./files-kit"
  import { icon } from "./kit"

  let { file }: { file?: WorkspaceFile } = $props()
  let { Glyph, color } = $derived(file ? mimeInfo(file.type) : { Glyph: FolderClosed, color: "var(--chart-4)" })
</script>

<span class="grid size-8 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--file-color)_12%,transparent)] text-[color:var(--file-color)]" style:--file-color={color}><Glyph {...icon} /></span>
