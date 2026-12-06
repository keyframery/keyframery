<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Subscription } from "./data"
  import { usePeopleT } from "./people-strings"
  import { subscriptionStatuses } from "./subscription-values"

  let { status }: Pick<Subscription, "status"> = $props()
  const t = usePeopleT()
</script>

<Badge variant={status === "active" ? "success" : status === "canceled" ? "secondary" : "outline"}>{t(subscriptionStatuses[status])}</Badge>
