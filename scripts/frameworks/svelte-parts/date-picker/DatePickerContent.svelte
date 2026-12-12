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
  @@MOVES(DatePickerContent)

  let { class: className, style, children: content, sideOffset = 6, collisionPadding = 12, anchor, ...rest }: DatePickerContentProps = $props()
  const picker = getContext<PickerContext | undefined>(pickerKey)
  const speed = useInheritedSpeed()
</script>

<SdkContent
  data-direction={picker?.direction ?? "none"}
  {...rest} @@ATTACH
  {sideOffset}
  {collisionPadding}
  anchor={anchor ?? picker?.field}
  style={withSpeedStyle(style, speed())}
  class={cn(@@CLASS(DatePickerContent,0), className)}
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
