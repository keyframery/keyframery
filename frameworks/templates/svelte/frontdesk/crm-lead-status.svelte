<script lang="ts">
  import { Badge, type BadgeProps } from "$lib/components/keyframery/badge"

  import { leadStatuses } from "./crm-lead-fields"
  import type { Lead } from "./data"
  import { useT } from "./i18n"

  let { status }: { status: Lead["status"] } = $props()
  const t = useT()
  let variant: BadgeProps["variant"] = $derived(status === "converted" || status === "qualified" ? "success" : status === "unqualified" ? "outline" : "secondary")
</script>

<Badge {variant}>{t(leadStatuses[status])}</Badge>
