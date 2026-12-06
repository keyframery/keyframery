<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import { companyStatuses } from "./crm-company-sheet.svelte"
  import type { Company } from "./data"
  import { useT } from "./i18n"

  let { status }: { status: Company["status"] } = $props()
  const t = useT()
  let variant = $derived<"success" | "secondary" | "outline">(status === "customer" ? "success" : status === "prospect" ? "secondary" : "outline")
</script>

<Badge {variant}>{t(companyStatuses[status])}</Badge>
