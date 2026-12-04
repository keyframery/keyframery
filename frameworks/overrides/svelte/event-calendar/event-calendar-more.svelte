<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarMoreProps = PartProps<SdkPartProps<"button", StateOf<typeof eventCalendar, "more">>> & { value: string; date: string; ids: readonly string[] }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { value, date, ids, ...props }: EventCalendarMoreProps = $props()
  const part = usePart(eventCalendar, "more", () => ({ value, date, ids }))
</script>

{#if part.present}<Part tag="button" {part} {props} />{/if}
