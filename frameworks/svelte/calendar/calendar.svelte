<script module lang="ts">
  import { Calendar as SdkCalendar } from "@ui-sdk/svelte/calendar"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type CalendarProps = PartProps<ComponentProps<typeof SdkCalendar>> & SpeedProps
</script>

<script lang="ts">
  import { setContext } from "svelte"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import CalendarGrid from "./calendar-grid.svelte"
  import CalendarHeader from "./calendar-header.svelte"
  import CalendarHeading from "./calendar-heading.svelte"
  import CalendarNext from "./calendar-next.svelte"
  import CalendarPrevious from "./calendar-previous.svelte"
  import { shownMonthKey } from "./context"

  let { speed, class: className, style, children: content, months, value = $bindable(), month = $bindable(), onMonthChange, ...rest }: CalendarProps = $props()
  const count = $derived(Math.max(1, Math.floor(months ?? 1) || 1))
  const shown = setContext(shownMonthKey, { current: null as string | null })
  let direction = $state<"next" | "previous" | "none">("none")
  useSpeed(() => speed)

  const classes = cn(
    "group/calendar",
    "flex w-fit flex-col gap-2 rounded-[var(--calendar-radius,14px)] bg-[var(--calendar-face,var(--card))] p-3 text-[color:var(--calendar-ink,var(--card-foreground))]",
    "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04),0_6px_16px_-6px_rgb(0_0_0/0.1)]",
    "dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_6px_16px_-6px_rgb(0_0_0/0.6)]",
  )
</script>

<SdkCalendar
  data-direction={direction}
  {...rest}
  {months}
  bind:value
  bind:month
  class={cn(classes, className)}
  style={withSpeedStyle(style, speedValue(speed))}
  onMonthChange={(next, details) => {
    direction = shown.current && next < shown.current ? "previous" : "next"
    onMonthChange?.(next, details)
  }}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <CalendarHeader>
        <CalendarPrevious />
        <CalendarHeading />
        <CalendarNext />
      </CalendarHeader>
      <div class="flex gap-4">
        {#each Array(count) as _, offset (offset)}
          <CalendarGrid {offset} />
        {/each}
      </div>
    {/if}
  {/snippet}
</SdkCalendar>
