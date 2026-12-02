<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type FilterValuesRootProps = Omit<PartProps<ComponentProps<typeof valuesParts.Root>>, "value" | "chosen"> & { innerClass?: string }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { useFilterState, valuesParts } from "./primitive"

  let { children: content, innerClass, ...rest }: FilterValuesRootProps = $props()
  const state = useFilterState("FilterValues")
  const base = cn(
    "inline-flex w-max shrink-0 items-center",
    "[&>*]:transition-[opacity,scale,filter] [&>*]:duration-[calc(420ms*var(--kf-speed,1))] [&>*]:ease-pop",
    "[&>*]:starting:scale-[calc(0.95-0.35*var(--kf-flourish,1))] [&>*]:starting:opacity-0 [&>*]:starting:blur-[calc(3px*var(--kf-flourish,1))]",
    "[&>*]:[transition-delay:calc((min(sibling-index(),6)-1)*calc(70ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
    "motion-reduce:[&>*]:transition-none!",
  )
</script>

<valuesParts.Root {...rest} value={state().value} chosen={state().chosen}>
  {#snippet children(values)}
    <span class="sr-only">{values.summary}</span>
    <span data-filter-values-row="" aria-hidden="true" class={cn(base, innerClass)}>{@render content?.(values)}</span>
  {/snippet}
</valuesParts.Root>
