<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { CollapsibleTrigger } from "@ui-sdk/svelte/collapsible"

  type OwnProps = {
    thinkingLabel?: string
    doneLabel?: (seconds: number | undefined) => string
  }

  export type ReasoningTriggerProps = Omit<PartProps<ComponentProps<typeof CollapsibleTrigger>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The button. With no content it shows the label, then a chevron that turns down as it opens. Your
     own content goes in the default slot, which receives the collapsible's `state`. */

  import { cn } from "$lib/utils"
  import ReasoningLabel from "./reasoning-label.svelte"
  import { chevronClass, triggerClass } from "./parts"

  let { class: className, children: content, thinkingLabel, doneLabel, ...rest }: ReasoningTriggerProps = $props()
</script>

<CollapsibleTrigger {...rest} class={cn(triggerClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <ReasoningLabel {...{ ...(thinkingLabel !== undefined ? { thinkingLabel } : {}), ...(doneLabel ? { doneLabel } : {}) }} />
    {/if}
    <span data-slot="reasoning-chevron" aria-hidden="true" class={chevronClass}>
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
