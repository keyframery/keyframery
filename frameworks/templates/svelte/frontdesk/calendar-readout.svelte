<script lang="ts">
  /* The readout over a drag or keyboard move: the new range, then its length and how far it moved. */
  import type { Ghost } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { cn } from "$lib/utils"
  import { tagClass } from "$lib/components/keyframery/event-calendar/styles"

  import { useCalendarCopy } from "./calendar-copy"

  let { ghost, class: className }: { ghost: Ghost; class?: string } = $props()
  const copy = useCalendarCopy()
</script>

<span aria-hidden="true" data-slot="event-calendar-readout" data-invalid={ghost.message ? "true" : "false"} class={cn(tagClass, className)}>
  <span dir="auto" class="text-start font-semibold tabular-nums">{ghost.readout.range}</span>
  <span dir="auto" class="text-start tabular-nums opacity-75">{ghost.message ? copy(ghost.message) : ghost.readout.detail}</span>
</span>
