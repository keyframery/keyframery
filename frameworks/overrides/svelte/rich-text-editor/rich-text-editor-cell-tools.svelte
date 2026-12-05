<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorCellToolsProps = PartProps<ComponentProps<typeof parts.CellTools>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorCellToolsProps = $props()
</script>

<parts.CellTools {...props} />
