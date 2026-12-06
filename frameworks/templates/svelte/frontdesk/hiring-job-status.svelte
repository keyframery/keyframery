<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Job } from "./data"
  import { jobStatusName } from "./hiring-kit"
  import { useT } from "./i18n"

  let { status }: { status: Job["status"] } = $props()
  const t = useT()
</script>

<Badge variant={status === "open" ? "success" : status === "draft" ? "secondary" : "outline"} class="whitespace-nowrap">{t(jobStatusName[status])}</Badge>
