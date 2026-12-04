<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarColumnHeaderProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "column-header">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, ...props }: EventCalendarColumnHeaderProps = $props()
  const part = usePart(eventCalendar, "column-header", () => ({ value }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
