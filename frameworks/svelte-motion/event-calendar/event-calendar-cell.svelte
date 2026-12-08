<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarCellProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "cell">>> & ScheduleCell
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar, type ScheduleCell } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, row, col, date, instant, unavailable, ...props }: EventCalendarCellProps = $props()
  const part = usePart(eventCalendar, "cell", () => ({ value, row, col, date, instant, unavailable }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
