<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorClearDialogProps = PartProps<ComponentProps<typeof parts.ClearDialog>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorClearDialogProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.ClearDialog {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
