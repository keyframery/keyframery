<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarRowProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "row">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarRowProps = $props()
  const part = usePart(eventCalendar, "row", () => ({ value }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
