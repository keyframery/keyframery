<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorTableMenuProps = PartProps<ComponentProps<typeof parts.TableMenu>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorTableMenuProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.TableMenu {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
