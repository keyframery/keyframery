<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorToolbarGroupProps = PartProps<ComponentProps<typeof parts.ToolbarGroup>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorToolbarGroupProps = $props()
</script>

<parts.ToolbarGroup {...props} />
