<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorFloatingToolbarProps = PartProps<ComponentProps<typeof parts.FloatingToolbar>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorFloatingToolbarProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.FloatingToolbar {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
