<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorToolbarProps = PartProps<ComponentProps<typeof parts.Toolbar>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorToolbarProps = $props()
</script>

<parts.Toolbar {...props} />
