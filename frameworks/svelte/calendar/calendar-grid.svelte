<script module lang="ts">
  import { CalendarGrid as SdkGrid } from "@ui-sdk/svelte/calendar"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type CalendarGridProps = PartProps<ComponentProps<typeof SdkGrid>>
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import { cn } from "$lib/utils"
  import CalendarWeekdays from "./calendar-weekdays.svelte"
  import CalendarWeeks from "./calendar-weeks.svelte"
  import RememberMonth from "./_remember-month.svelte"
  import { shownMonthKey, type ShownMonth } from "./context"

  let { class: className, children: content, offset = 0, ...rest }: CalendarGridProps = $props()
  const shown = getContext<ShownMonth | undefined>(shownMonthKey)
</script>

<SdkGrid {...rest} {offset} class={cn("relative isolate [anchor-scope:--kf-day-a,--kf-day-b] before:pointer-events-none before:absolute before:-z-10 before:opacity-0 before:content-[''] before:[position-anchor:--kf-day-a] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)] before:[transition:top_calc(300ms*var(--kf-speed,1))_var(--ease-spring),right_calc(300ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(300ms*var(--kf-speed,1))_var(--ease-spring),left_calc(300ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(220ms*var(--kf-speed,1))_var(--ease-house)_calc(180ms*var(--kf-speed,1))] motion-reduce:before:[transition:none]! after:pointer-events-none after:absolute after:-z-10 after:opacity-0 after:content-[''] after:[position-anchor:--kf-day-b] after:top-[anchor(top)] after:right-[anchor(right)] after:bottom-[anchor(bottom)] after:left-[anchor(left)] after:[transition:top_calc(300ms*var(--kf-speed,1))_var(--ease-spring),right_calc(300ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(300ms*var(--kf-speed,1))_var(--ease-spring),left_calc(300ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(220ms*var(--kf-speed,1))_var(--ease-house)_calc(180ms*var(--kf-speed,1))] motion-reduce:after:[transition:none]! has-[[data-slot=calendar-day][data-selected]:not([data-range-middle]),[data-slot=calendar-day][data-range-start]]:before:opacity-100 has-[[data-slot=calendar-day][data-range-end]]:after:opacity-100 group-data-[mode=multiple]/calendar:before:hidden group-data-[mode=multiple]/calendar:after:hidden border-separate border-spacing-x-0 border-spacing-y-[var(--calendar-gap,0.125rem)] data-disabled:opacity-50 before:rounded-[9px] before:bg-[var(--calendar-accent,var(--primary))] after:rounded-[9px] after:bg-[var(--calendar-accent,var(--primary))] before:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.25)] after:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.25)] dark:before:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_1px_2px_rgb(0_0_0/0.5)] dark:after:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_1px_2px_rgb(0_0_0/0.5)]", className)}>
  {#snippet children(grid)}
    {#if shown && offset === 0}
      <RememberMonth {shown} month={grid.month} />
    {/if}
    {#key grid.month}
      {#if content}
        {@render content(grid)}
      {:else}
        <CalendarWeekdays />
        <CalendarWeeks />
      {/if}
    {/key}
  {/snippet}
</SdkGrid>
