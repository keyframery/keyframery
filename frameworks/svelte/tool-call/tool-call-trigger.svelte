<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { CollapsibleTrigger } from "@ui-sdk/svelte/collapsible"

  export type ToolCallTriggerProps = PartProps<ComponentProps<typeof CollapsibleTrigger>>
</script>

<script lang="ts">
  /* The header row: a full-width button that opens the body, with a chevron at the end that turns as it opens. */

  import { cn } from "$lib/utils"
  import { triggerClass } from "./parts"

  let { class: className, children: content, ...rest }: ToolCallTriggerProps = $props()
</script>

<CollapsibleTrigger {...rest} class={cn(triggerClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
    <span
      data-slot="tool-call-chevron"
      aria-hidden="true"
      class="inline-grid shrink-0 place-items-center transition-[rotate] duration-[calc(420ms*var(--kf-speed,1))] ease-spring group-data-open/tool-call-trigger:rotate-180 motion-reduce:transition-none!"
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
        <path d="m4 6 4 4 4-4"></path>
      </svg>
    </span>
  {/snippet}
</CollapsibleTrigger>
