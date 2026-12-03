<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarGridProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "grid">>> & { value: string; rows: number; cols: number }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, rows, cols, ...props }: EventCalendarGridProps = $props()
  const part = usePart(eventCalendar, "grid", () => ({ value, rows, cols }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
