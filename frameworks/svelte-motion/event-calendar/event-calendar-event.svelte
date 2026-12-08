<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarEventProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "event">>> & { value: string; eventId: string; cell?: ScheduleCell }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar, type ScheduleCell } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, eventId, cell, ...props }: EventCalendarEventProps = $props()
  const part = usePart(eventCalendar, "event", () => ({ value, eventId, cell }))
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
