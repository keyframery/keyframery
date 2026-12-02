<script module lang="ts">
  import { CalendarGrid as SdkGrid } from "@ui-sdk/svelte/date-picker"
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
  import { pickerKey, type PickerContext } from "./context"

  let { class: className, children: content, offset = 0, ...rest }: CalendarGridProps = $props()
  const shown = getContext<PickerContext | undefined>(pickerKey)?.shown
</script>

<SdkGrid {...rest} {offset} class={cn(@@CLASS(CalendarGrid,0), className)}>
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
