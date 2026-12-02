<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { labelClass, parts } from "./parts"

  type OwnProps = {
    thinkingLabel?: string
    doneLabel?: (seconds: number | undefined) => string
  }

  export type ReasoningLabelProps = Omit<PartProps<ComponentProps<typeof parts.Label>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* "Thinking…" with a light passing through it while it streams, "Thought for 12s" after. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, thinkingLabel = "Thinking…", doneLabel = (seconds: number | undefined) => (seconds === undefined ? "Thought for a few seconds" : `Thought for ${seconds}s`), ...rest }: ReasoningLabelProps = $props()
</script>

<parts.Label {...rest} class={cn(labelClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {state.streaming ? thinkingLabel : doneLabel(state.seconds)}
    {/if}
  {/snippet}
</parts.Label>
