<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { PromptComposerToolbarPart } from "./parts"

  export type PromptComposerToolbarProps = PartProps<ComponentProps<typeof PromptComposerToolbarPart>>
</script>

<script lang="ts">
  /* The row of actions along the foot. */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: PromptComposerToolbarProps = $props()
</script>

<PromptComposerToolbarPart {...rest} class={cn('', className)} children={content} />
