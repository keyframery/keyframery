<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Invoice } from "./data"
  import { invoiceStatuses, usePeopleT } from "./people-strings"

  let { status, class: className }: Pick<Invoice, "status"> & { class?: string } = $props()
  const t = usePeopleT()
</script>

<Badge variant={status === "paid" ? "success" : status === "overdue" ? "destructive" : status === "draft" ? "outline" : "secondary"}
  class={className}>{t(invoiceStatuses[status])}</Badge>
