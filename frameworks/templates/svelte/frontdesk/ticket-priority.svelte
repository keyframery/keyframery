<script lang="ts">
  import type { Ticket } from "./data"
  import { usePeopleT } from "./people-strings"
  import { priorityLabels } from "./tickets-kit.svelte"

  let { value }: { value: Ticket["priority"] } = $props()
  const t = usePeopleT()
  const dots = { urgent: "bg-destructive", high: "bg-amber-500", normal: "bg-foreground/35", low: "bg-foreground/20" }
</script>

<span class="inline-flex items-center gap-1.5"><span aria-hidden="true" class={`size-1.5 rounded-full ${dots[value]}`}></span>{t(priorityLabels[value])}</span>
