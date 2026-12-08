<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ScrollAreaContent } from "$lib/components/keyframery/scroll-area"

  export type MessageScrollerContentProps = PartProps<ComponentProps<typeof ScrollAreaContent>>
</script>

<script lang="ts">
  /* The conversation's column: messages stack from the bottom. */
  import { cn } from "$lib/utils"
  import { contentClass } from "./parts"

  let { class: className, children: content, ...rest }: MessageScrollerContentProps = $props()
</script>

<ScrollAreaContent {...rest} class={cn(contentClass, className)} children={content} />
