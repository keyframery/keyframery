<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorExpandTriggerProps = PartProps<ComponentProps<typeof parts.ExpandTrigger>>
</script>

<script lang="ts">
  import { parts, commandMotion } from "./parts"
  import { cn } from "$lib/utils"

  let { class: className, ...props }: RichTextEditorExpandTriggerProps = $props()
</script>

<parts.ExpandTrigger {...props} class={cn("kf-editor-key", commandMotion, className)} />
