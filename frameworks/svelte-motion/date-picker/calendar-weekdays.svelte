<script module lang="ts">
  import { CalendarWeekdays as SdkWeekdays } from "@ui-sdk/svelte/date-picker"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type CalendarWeekdaysProps = PartProps<ComponentProps<typeof SdkWeekdays>>
</script>

<script lang="ts">
  import CalendarWeekday from "./calendar-weekday.svelte"

  let { children: content, ...rest }: CalendarWeekdaysProps = $props()
</script>

<SdkWeekdays {...rest}>
  {#snippet children(index)}
    {#if content}
      {@render content(index)}
    {:else}
      <CalendarWeekday {index} />
    {/if}
  {/snippet}
</SdkWeekdays>
