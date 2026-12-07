<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Member } from "./data"
  import { usePeopleT } from "./people-strings"

  let { status }: { status: Member["status"] } = $props()
  const t = usePeopleT()
  const statuses = { active: "Active", invited: "Invited", unverified: "Unverified" } as const
</script>

<Badge variant={status === "active" ? "success" : "secondary"}>{t(statuses[status])}</Badge>
