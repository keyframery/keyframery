<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type RichTextEditorMentionListProps = PartProps<ComponentProps<typeof parts.MentionList>>
</script>

<script lang="ts">
  import { parts } from "./parts"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, style, ...props }: RichTextEditorMentionListProps = $props()
  const inheritedSpeed = useInheritedSpeed()
</script>

<parts.MentionList {...props} class={className} style={withSpeedStyle(style, inheritedSpeed())} />
