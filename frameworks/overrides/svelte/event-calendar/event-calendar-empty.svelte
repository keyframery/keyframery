<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarEmptyProps = PartProps<SdkPartProps<"p", StateOf<typeof eventCalendar, "empty">>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let props: EventCalendarEmptyProps = $props()
  const part = usePart(eventCalendar, "empty")
</script>

{#if part.present}<Part tag="p" {part} {props} />{/if}
