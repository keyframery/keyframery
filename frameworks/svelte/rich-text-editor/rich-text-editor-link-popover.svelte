<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorLinkPopoverProps = PartProps<ComponentProps<typeof parts.LinkPopover>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorLinkPopoverProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.LinkPopover {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
