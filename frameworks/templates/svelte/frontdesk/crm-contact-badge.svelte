<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { Contact } from "./data"
  import { useT } from "./i18n"

  let { status }: { status: Contact["status"] } = $props()
  const t = useT()
</script>

<Badge variant={status === "active" ? "success" : "secondary"}>{t(status === "active" ? "Active" : "Inactive")}</Badge>
