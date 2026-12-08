<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import FilterValuesRoot from "./filter-values-root.svelte"

  type OwnProps = { max?: number; innerClass?: string
  }

  export type FilterValuesProps = Omit<PartProps<ComponentProps<typeof FilterValuesRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The chosen values: a hairline, then up to `max` badges, else "3 selected" with the number rolling.
     In a narrow bar (under 28rem) only the number shows. The box's width follows its row on a spring and
     each badge pops in, one after another. */
  import { Badge } from "$lib/components/keyframery/badge"
  import { cn } from "$lib/utils"
  let { class: className, max = 2, innerClass, ...rest }: FilterValuesProps = $props()
  const base = cn(
    "relative inline-flex shrink-0 overflow-hidden w-(--filter-values-width,auto)",
    "transition-[width,opacity] duration-[calc(460ms*var(--kf-speed,1))] ease-spring data-empty:opacity-0 data-empty:duration-[calc(260ms*var(--kf-speed,1))] data-empty:ease-house",
    "motion-reduce:transition-none!",
  )
  const badge = "h-5 rounded-[5px] bg-[var(--filter-badge,var(--secondary))] px-1.5 font-medium"
</script>

<FilterValuesRoot {innerClass} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if state.count !== 0}
      <span class="mx-2 h-4 w-px bg-border"></span>
      <Badge
        variant="secondary"
        count={state.count}
        class={cn(badge, state.count > max ? 'inline-flex' : 'hidden @max-md/filter-bar:inline-flex')}
      >
        {#if state.count > max}
          selected
        {/if}
      </Badge>
      {#if state.count <= max}
        {#each state.chosen as label, index (state.value[index])}
          <Badge variant="secondary" class={cn('ml-1', badge, 'first-of-type:ml-0 @max-md/filter-bar:hidden')}>{label}</Badge>
        {/each}
      {/if}
    {/if}
  {/snippet}
</FilterValuesRoot>
