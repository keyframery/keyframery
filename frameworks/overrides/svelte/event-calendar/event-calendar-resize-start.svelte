<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarResizeStartProps = PartProps<SdkPartProps<"span", StateOf<typeof eventCalendar, "resize-start">>> & { value: string; eventId: string; cell: ScheduleCell }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar, type ScheduleCell } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, eventId, cell, ...props }: EventCalendarResizeStartProps = $props()
  const part = usePart(eventCalendar, "resize-start", () => ({ value, eventId, cell }))
</script>

{#if part.present}<Part tag="span" {part} {props} />{/if}
