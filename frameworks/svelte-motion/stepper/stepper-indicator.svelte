<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { itemValueKey, parts } from "./parts"

  export type StepperIndicatorProps = Omit<PartProps<ComponentProps<typeof parts.Indicator>>, "value"> & {
    value?: string
  }
</script>

<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "$lib/utils"

  import { checkPathClass, indicatorClass, numberClass, numberGoneClass } from "./classes"

  let { value, class: className, children: content, ...rest }: StepperIndicatorProps = $props()
  const readItemValue = getContext<(() => string) | undefined>(itemValueKey)
</script>

<parts.Indicator {...rest} value={value ?? readItemValue?.() ?? ""} class={cn(indicatorClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <span class={cn(numberClass, (state.state === "complete" || state.state === "error") && numberGoneClass)}>
        {state.index + 1}
      </span>
      {#if state.state === "complete"}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5">
          <path d="M3.5 8.5 6.5 11.5 12.5 4.75" pathLength={1} class={checkPathClass} />
        </svg>
      {/if}
      {#if state.state === "error"}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" class="size-3.5">
          <path d="M8 4.5v4.25" />
          <path d="M8 11.5h.01" />
        </svg>
      {/if}
    {/if}
  {/snippet}
</parts.Indicator>
