<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorBlockInsertProps = PartProps<ComponentProps<typeof parts.BlockInsert>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorBlockInsertProps = $props()
</script>

<parts.BlockInsert {...props} />
