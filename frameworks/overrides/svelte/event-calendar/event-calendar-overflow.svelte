<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarOverflowProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "overflow">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarOverflowProps = $props()
  const part = usePart(eventCalendar, "overflow")
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
