<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorImageToolbarProps = PartProps<ComponentProps<typeof parts.ImageToolbar>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorImageToolbarProps = $props()
</script>

<parts.ImageToolbar {...props} />
