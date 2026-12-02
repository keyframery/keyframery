<script module lang="ts">
  import { TimelineMarker as SdkTimelineMarker } from "@ui-sdk/svelte/timeline"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type TimelineMarkerProps = PartProps<ComponentProps<typeof SdkTimelineMarker>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TimelineMarkerProps = $props()
  const classes = @@CLASS(TimelineMarker)
</script>

<SdkTimelineMarker {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if state.status === "complete"}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m4.5 8.25 2.25 2.25 4.75-5"></path>
      </svg>
    {/if}
  {/snippet}
</SdkTimelineMarker>
