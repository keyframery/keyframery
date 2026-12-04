<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarAgendaProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "agenda">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarAgendaProps = $props()
  const part = usePart(eventCalendar, "agenda")
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
