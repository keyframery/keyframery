<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import type { Order } from "./data"
  import { PAYMENT } from "./kit"

  let { order }: { order: Order } = $props()
  let payment = $derived(PAYMENT[order.payment])
</script>

<Badge variant={payment.variant}>{payment.label}</Badge>
