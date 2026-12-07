<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import { activityTypes } from "./crm-activity"
  import type { Activity } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"

  let { type }: { type: Activity["type"] } = $props()
  const t = useT()
  let metadata = $derived(activityTypes[type])
</script>

<Badge variant="outline"><metadata.icon {...icon} class="size-3" />{t(metadata.label)}</Badge>
