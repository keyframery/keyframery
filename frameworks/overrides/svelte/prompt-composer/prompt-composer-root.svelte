<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { PromptComposerRootPart, rootMotion } from "./parts"

  export type PromptComposerRootProps = PartProps<ComponentProps<typeof PromptComposerRootPart>>
</script>

<script lang="ts">
  /* The primitive root (React: primitives/prompt-composer `PromptComposer`). Everything that follows
     the status is styled from it (`group/prompt-composer`). */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: PromptComposerRootProps = $props()
</script>

<PromptComposerRootPart {...rest} class={cn(rootMotion, className)} children={content} />
