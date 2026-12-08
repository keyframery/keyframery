<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarTodayProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "today">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarTodayProps = $props()
  const part = usePart(eventCalendar, "today")
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
