<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import type { Ticket } from "./data"
  import { usePeopleT } from "./people-strings"
  import { statusLabels } from "./tickets-kit.svelte"

  let { status }: { status: Ticket["status"] } = $props()
  const t = usePeopleT()
</script>

<Badge variant={status === "resolved" ? "success" : status === "open" ? "outline" : "secondary"}>{t(statusLabels[status])}</Badge>
