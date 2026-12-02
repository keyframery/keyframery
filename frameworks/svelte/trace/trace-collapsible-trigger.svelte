<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { CollapsibleTrigger } from "@ui-sdk/svelte/collapsible"

  export type TraceCollapsibleTriggerProps = PartProps<ComponentProps<typeof CollapsibleTrigger>>
</script>

<script lang="ts">
  /* The button around a line. A chevron after the line turns down on a spring as the row opens. */

  import { cn } from "$lib/utils"
  import { traceTriggerClass } from "./parts"

  let { class: className, children: content, ...rest }: TraceCollapsibleTriggerProps = $props()
</script>

<CollapsibleTrigger {...rest} class={cn(traceTriggerClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
    <span
      data-slot="trace-chevron"
      aria-hidden="true"
      class="inline-grid shrink-0 place-items-center transition-[rotate] duration-[calc(460ms*var(--kf-speed,1))] ease-spring group-data-open/trace-trigger:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none!"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="size-3.5"
      >
        <path d="m6 4 4 4-4 4"></path>
      </svg>
    </span>
  {/snippet}
</CollapsibleTrigger>
