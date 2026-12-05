<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorBlockHandleProps = PartProps<ComponentProps<typeof parts.BlockHandle>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorBlockHandleProps = $props()
</script>

<parts.BlockHandle {...props} />
