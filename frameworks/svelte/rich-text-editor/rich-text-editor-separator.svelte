<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorSeparatorProps = PartProps<ComponentProps<typeof parts.Separator>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorSeparatorProps = $props()
</script>

<parts.Separator {...props} />
