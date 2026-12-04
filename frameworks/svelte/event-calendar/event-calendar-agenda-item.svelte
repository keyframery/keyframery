<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarAgendaItemProps = PartProps<SdkPartProps<"li", StateOf<typeof eventCalendar, "agenda-item">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarAgendaItemProps = $props()
  const part = usePart(eventCalendar, "agenda-item", () => ({ value }))
</script>

{#if part.present}<Part tag="li" {part} {props} />{/if}
