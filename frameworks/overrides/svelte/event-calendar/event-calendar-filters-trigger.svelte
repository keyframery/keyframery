<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarFiltersTriggerProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "filters-trigger">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarFiltersTriggerProps = $props()
  const part = usePart(eventCalendar, "filters-trigger")
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
