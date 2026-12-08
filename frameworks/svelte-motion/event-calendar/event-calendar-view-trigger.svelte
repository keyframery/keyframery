<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarViewTriggerProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "view-trigger">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarViewTriggerProps = $props()
  const part = usePart(eventCalendar, "view-trigger")
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
