<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarAgendaGroupProps = PartProps<SdkPartProps<"section", StateOf<typeof eventCalendar, "agenda-group">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarAgendaGroupProps = $props()
  const part = usePart(eventCalendar, "agenda-group", () => ({ value }))
</script>

{#if part.present}<Part tag="section" {part} {props} />{/if}
