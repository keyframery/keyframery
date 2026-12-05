<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorExpandTriggerProps = PartProps<ComponentProps<typeof parts.ExpandTrigger>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorExpandTriggerProps = $props()
</script>

<parts.ExpandTrigger {...props} />
