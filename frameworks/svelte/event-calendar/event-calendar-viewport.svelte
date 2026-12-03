<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type EventCalendarViewportProps = Omit<PartProps<SdkPartProps<"div", StateOf<typeof eventCalendar, "viewport">>>, "ref"> & { ref?: HTMLDivElement | null }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { eventCalendar } from "$lib/components/keyframery/core/event-calendar-core"

  let { ref = $bindable(), render, ...props }: EventCalendarViewportProps = $props()
  const part = usePart(eventCalendar, "viewport")
</script>

{#snippet viewport({ props: attrs, state, children }: Parameters<NonNullable<EventCalendarViewportProps["render"]>>[0])}
  <div bind:this={ref} {...attrs}>{@render children?.(state)}</div>
{/snippet}

{#if part.present}<Part tag="div" {part} props={{ ...props, render: render ?? viewport }} />{/if}
