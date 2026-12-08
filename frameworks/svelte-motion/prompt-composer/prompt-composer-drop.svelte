<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { PromptComposerDropPart, dropMotion } from "./parts"

  export type PromptComposerDropProps = PartProps<ComponentProps<typeof PromptComposerDropPart>>
</script>

<script lang="ts">
  /* Shown over the box while files are dragged over it. Fades in; its content rises a little. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: PromptComposerDropProps = $props()
</script>

<PromptComposerDropPart {...rest} class={cn(dropMotion, className)} children={content} />
