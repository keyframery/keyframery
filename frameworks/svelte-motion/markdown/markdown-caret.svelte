<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { caretMotion, parts } from "./parts"

  export type MarkdownCaretProps = PartProps<ComponentProps<typeof parts.Caret>>
</script>

<script lang="ts">
  /* The caret pulses softly while the text arrives. It is the "still writing" signal, so it keeps
     pulsing at any flourish; reduced motion holds it still. */
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: MarkdownCaretProps = $props()
</script>

<parts.Caret {...rest} class={cn(caretMotion, className)} />
