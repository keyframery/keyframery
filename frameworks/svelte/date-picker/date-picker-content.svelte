<script module lang="ts">
  import { DatePickerContent as SdkContent } from "@ui-sdk/svelte/date-picker"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type DatePickerContentProps = PartProps<ComponentProps<typeof SdkContent>>
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import CalendarGrid from "./calendar-grid.svelte"
  import CalendarHeader from "./calendar-header.svelte"
  import CalendarHeading from "./calendar-heading.svelte"
  import CalendarNext from "./calendar-next.svelte"
  import CalendarPrevious from "./calendar-previous.svelte"
  import { pickerKey, type PickerContext } from "./context"

  let { class: className, style, children: content, sideOffset = 6, collisionPadding = 12, anchor, ...rest }: DatePickerContentProps = $props()
  const picker = getContext<PickerContext | undefined>(pickerKey)
  const speed = useInheritedSpeed()
</script>

<SdkContent
  data-direction={picker?.direction ?? "none"}
  {...rest}
  {sideOffset}
  {collisionPadding}
  anchor={anchor ?? picker?.field}
  style={withSpeedStyle(style, speed())}
  class={cn("group/picker-content origin-(--transform-origin) transition-[opacity,scale,translate,filter] duration-[calc(380ms*var(--kf-speed,1))] ease-spring data-starting-style:scale-[calc(0.95-0.09*var(--kf-flourish,1))] data-starting-style:opacity-0 data-starting-style:blur-[calc(6px*var(--kf-flourish,1))] data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:blur-[calc(6px*var(--kf-flourish,1))] data-ending-style:duration-[calc(150ms*var(--kf-speed,1))] data-ending-style:ease-house data-[side=bottom]:data-starting-style:-translate-y-2 data-[side=top]:data-starting-style:translate-y-2 data-[side=left]:data-starting-style:translate-x-2 data-[side=right]:data-starting-style:-translate-x-2 data-[presentation=sheet]:data-starting-style:scale-100 data-[presentation=sheet]:data-starting-style:blur-none data-[presentation=sheet]:data-starting-style:translate-none data-[presentation=sheet]:data-ending-style:scale-100 data-[presentation=sheet]:data-ending-style:blur-none data-[presentation=sheet]:data-ending-style:translate-none motion-reduce:transition-none! z-50 flex w-max flex-col gap-2 rounded-[var(--date-picker-radius,14px)] bg-[var(--date-picker-face,var(--popover))] p-3 text-[color:var(--date-picker-ink,var(--popover-foreground))] outline-none shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-8px_rgb(0_0_0/0.7)] data-[presentation=sheet]:m-0 data-[presentation=sheet]:w-auto! data-[presentation=sheet]:min-w-0! data-[presentation=sheet]:max-w-none! data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:pt-6 data-[presentation=sheet]:pb-[calc(0.75rem+env(safe-area-inset-bottom))] data-[presentation=sheet]:after:pointer-events-none data-[presentation=sheet]:after:absolute data-[presentation=sheet]:after:top-2 data-[presentation=sheet]:after:left-1/2 data-[presentation=sheet]:after:h-1 data-[presentation=sheet]:after:w-9 data-[presentation=sheet]:after:-translate-x-1/2 data-[presentation=sheet]:after:rounded-full data-[presentation=sheet]:after:bg-foreground/15 data-[presentation=sheet]:after:content-[''] data-[presentation=sheet]:items-center", className)}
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
        {#each Array(picker?.months ?? 1) as _, offset (offset)}
          <CalendarGrid {offset} />
        {/each}
      </div>
    {/if}
  {/snippet}
</SdkContent>
