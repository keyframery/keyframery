<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorSlashMenuProps = PartProps<ComponentProps<typeof parts.SlashMenu>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorSlashMenuProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.SlashMenu {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
