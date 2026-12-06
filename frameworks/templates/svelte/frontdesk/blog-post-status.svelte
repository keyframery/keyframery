<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import { postStatusName } from "./blog-kit"
  import type { Post } from "./data"
  import { useT } from "./i18n"

  let { status }: { status: Post["status"] } = $props()
  const t = useT()
</script>

<Badge variant={status === "published" ? "success" : status === "scheduled" ? "outline" : "secondary"} class="whitespace-nowrap">{t(postStatusName[status])}</Badge>
