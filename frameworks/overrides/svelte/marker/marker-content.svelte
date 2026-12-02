<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { contentLook, contentMotion, MarkerContentPart } from "./parts"

  export type MarkerContentProps = PartProps<ComponentProps<typeof MarkerContentPart>>
</script>

<script lang="ts">
  /* The words: they rise in, and while pending a light sweeps across them. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: MarkerContentProps = $props()
</script>

<MarkerContentPart {...rest} class={cn(contentMotion, contentLook, className)} children={content} />
