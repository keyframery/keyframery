<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { TraceIconPart, traceIconClass } from "./parts"

  export type TraceIconProps = PartProps<ComponentProps<typeof TraceIconPart>>
</script>

<script lang="ts">
  /* Decorative, 16px. With no content it shows its line's status; pass your own icon to name the action. */

  import { cn } from "$lib/utils"
  import TraceMarks from "./trace-marks.svelte"

  let { class: className, children: content, ...rest }: TraceIconProps = $props()
</script>

<TraceIconPart {...rest} class={cn(traceIconClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <TraceMarks />
    {/if}
  {/snippet}
</TraceIconPart>
