<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorPreviewTriggerProps = PartProps<ComponentProps<typeof parts.PreviewTrigger>>
</script>

<script lang="ts">
  import { parts } from "./parts"

  let { ...props }: RichTextEditorPreviewTriggerProps = $props()
</script>

<parts.PreviewTrigger {...props} />
