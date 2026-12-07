<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Project } from "./data"
  import { projectStatuses } from "./projects-kit"
  import { useProjectsT } from "./projects-strings"

  let { status }: { status: Project["status"] } = $props()
  const t = useProjectsT()
</script>

<Badge
  variant={status === "complete" ? "success" : status === "planning" ? "outline" : "secondary"}
  class={status === "active"
    ? "[--badge-face:color-mix(in_oklab,var(--chart-1)_12%,var(--card))]"
    : status === "on-hold" ? "[--badge-face:color-mix(in_oklab,var(--chart-4)_14%,var(--card))]" : undefined}
>
  {t(projectStatuses[status])}
</Badge>
