<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarAgendaListProps = PartProps<SdkPartProps<"ul", StateOf<typeof eventCalendar, "agenda-list">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarAgendaListProps = $props()
  const part = usePart(eventCalendar, "agenda-list", () => ({ value }))
</script>

{#if part.present}<Part tag="ul" {part} {props} />{/if}
