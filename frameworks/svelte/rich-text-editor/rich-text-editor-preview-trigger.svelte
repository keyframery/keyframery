<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorPreviewTriggerProps = PartProps<ComponentProps<typeof parts.PreviewTrigger>>
</script>

<script lang="ts">
  import { parts, commandMotion } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...props }: RichTextEditorPreviewTriggerProps = $props()
</script>

<parts.PreviewTrigger {...props} class={cn("kf-editor-key", commandMotion, className)} />
