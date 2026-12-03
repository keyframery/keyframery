<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarPreviousProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "previous">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarPreviousProps = $props()
  const part = usePart(eventCalendar, "previous")
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
