<script module lang="ts">
  import { CalendarWeeks as SdkWeeks } from "@ui-sdk/svelte/calendar"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type CalendarWeeksProps = PartProps<ComponentProps<typeof SdkWeeks>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import CalendarDay from "./calendar-day.svelte"

  let { class: className, children: content, ...rest }: CalendarWeeksProps = $props()
</script>

<SdkWeeks {...rest} class={cn("transition-[opacity,filter,translate] duration-[calc(460ms*var(--kf-speed,1))] ease-spring starting:opacity-0 starting:blur-[calc(6px*var(--kf-flourish,1))] group-data-[direction=none]/calendar:starting:opacity-100 group-data-[direction=none]/calendar:starting:blur-none group-data-[direction=next]/calendar:starting:translate-x-[calc(8px+20px*var(--kf-flourish,1))] group-data-[direction=previous]/calendar:starting:-translate-x-[calc(8px+20px*var(--kf-flourish,1))] motion-reduce:transition-none!", className)}>
  {#snippet children(cell)}
    {#if content}
      {@render content(cell)}
    {:else}
      <CalendarDay value={cell.date} />
    {/if}
  {/snippet}
</SdkWeeks>
