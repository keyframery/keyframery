<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarNowProps = PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "now">>> & { value: string; position: number }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, position, ...props }: EventCalendarNowProps = $props()
  const part = usePart(eventCalendar, "now", () => ({ value, position }))
</script>

{#if part.present}<Part tag="div" {part} {props} />{/if}
