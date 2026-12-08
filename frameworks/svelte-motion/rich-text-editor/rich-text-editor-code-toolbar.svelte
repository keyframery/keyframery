<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorCodeToolbarProps = PartProps<ComponentProps<typeof parts.CodeToolbar>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorCodeToolbarProps = $props()
</script>

<parts.CodeToolbar {...props} />
