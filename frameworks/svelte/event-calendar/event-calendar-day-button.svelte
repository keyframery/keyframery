<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarDayButtonProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "day-button">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarDayButtonProps = $props()
  const part = usePart(eventCalendar, "day-button", () => ({ value }))
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
