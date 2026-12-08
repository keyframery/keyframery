<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { PromptComposerCountPart, countMotion } from "./parts"

  export type PromptComposerCountProps = PartProps<ComponentProps<typeof PromptComposerCountPart>>
</script>

<script lang="ts">
  /* The count beside Send. Its colour eases as it nears the limit (data-near, data-over). */
  import { cn } from "$lib/utils"
  let { class: className, children: content, near, over, ...rest }: PromptComposerCountProps = $props()
</script>

<PromptComposerCountPart {...rest} {near} {over} class={cn(countMotion, className)} children={content} />
