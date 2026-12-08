<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorFindBarProps = PartProps<ComponentProps<typeof parts.FindBar>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorFindBarProps = $props()
</script>

<parts.FindBar {...props} />
