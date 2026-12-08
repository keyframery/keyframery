<script module lang="ts">
  import type { SpeedProps } from "$lib/keyframery"
  import type { FilterItem } from "./types"
  import type { FilterRootProps } from "./filter-root.svelte"

  export type FilterProps = Omit<FilterRootProps, "options"> & SpeedProps & {
    options?: readonly FilterItem[]
    maxBadges?: number
    placeholder?: string
    emptyText?: string
    hideSearch?: boolean
  }
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  import FilterRoot from "./filter-root.svelte"
  import FilterClear from "./filter-clear.svelte"
  import FilterContent from "./filter-content.svelte"
  import FilterEmpty from "./filter-empty.svelte"
  import FilterInput from "./filter-input.svelte"
  import FilterList from "./filter-list.svelte"
  import FilterOption from "./filter-option.svelte"
  import FilterSeparator from "./filter-separator.svelte"
  import FilterTrigger from "./filter-trigger.svelte"
  import FilterValues from "./filter-values.svelte"

  let { speed, options, maxBadges = 2, placeholder, emptyText = "No results.", hideSearch = false, label,
    class: className, children: content, value = $bindable(), open = $bindable(), ...rest }: FilterProps = $props()
</script>

<MotionSpeed {speed}>
  <FilterRoot {...rest} bind:value bind:open {options} {label} class={cn("inline-flex", className)}>
    {#snippet children(state)}
      {#if content}
        {@render content(state)}
      {:else}
        <FilterTrigger>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-plus lucide-plus-circle" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" /></svg>
          {label}<FilterValues max={maxBadges} />
        </FilterTrigger>
        <FilterContent>
          {#if !hideSearch}<FilterInput placeholder={placeholder ?? label} />{/if}
          <FilterEmpty>{emptyText}</FilterEmpty>
          <FilterList>
            {#each options ?? [] as option (option.value)}
              <FilterOption data-value={option.value} {...option}>{option.label}</FilterOption>
            {/each}
            <FilterSeparator class="hidden has-[+[data-slot=combobox-item]]:block" />
            <FilterClear />
          </FilterList>
        </FilterContent>
      {/if}
    {/snippet}
  </FilterRoot>
</MotionSpeed>
