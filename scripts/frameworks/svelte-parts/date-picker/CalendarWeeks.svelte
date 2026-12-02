<script module lang="ts">
  import { CalendarWeeks as SdkWeeks } from "@ui-sdk/svelte/date-picker"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type CalendarWeeksProps = PartProps<ComponentProps<typeof SdkWeeks>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import CalendarDay from "./calendar-day.svelte"

  let { class: className, children: content, ...rest }: CalendarWeeksProps = $props()
</script>

<SdkWeeks {...rest} class={cn(@@CLASS(CalendarWeeks,0), className)}>
  {#snippet children(cell)}
    {#if content}
      {@render content(cell)}
    {:else}
      <CalendarDay value={cell.date} />
    {/if}
  {/snippet}
</SdkWeeks>
