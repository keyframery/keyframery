<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type FilterInputProps = PartProps<ComponentProps<typeof ComboboxInput>> & { autoFocus?: boolean }
</script>

<script lang="ts">
  import { ComboboxInput } from "@ui-sdk/svelte/combobox"
  import { cn } from "$lib/utils"
  import { useFilterState } from "./primitive"
  let { autoFocus = true, "aria-label": ariaLabel, class: className, ...rest }: FilterInputProps = $props()
  const state = useFilterState("FilterInput")
  const base = "h-full min-w-0 flex-1 bg-transparent text-[13px] text-[color:var(--filter-ink,var(--foreground))] outline-none placeholder:text-muted-foreground"
</script>

<div data-slot="filter-search" class="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3 text-muted-foreground">
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-search" aria-hidden="true"><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
  <ComboboxInput aria-label={ariaLabel ?? `Search ${state().label}`} {...rest} class={cn(base, className)}
    {@attach (input) => { if (autoFocus) queueMicrotask(() => input.focus()) }} />
</div>
