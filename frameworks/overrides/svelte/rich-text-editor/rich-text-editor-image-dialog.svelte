<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorImageDialogProps = PartProps<ComponentProps<typeof parts.ImageDialog>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorImageDialogProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.ImageDialog {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
