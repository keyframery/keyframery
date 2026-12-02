<script lang="ts">
// Status dot
// `dot` adds a coloured dot before the label. When the label changes, pass it as
// `text` too so the dot pulses with the new status.

import { Badge } from "$lib/components/keyframery/badge"

const status = "Online"
</script>

<div class="flex flex-wrap items-center justify-center gap-2">
  <Badge dot variant="success" text={status}>{status}</Badge>
  <Badge dot variant="destructive">Delayed</Badge>
  <Badge dot variant="outline">Draft</Badge>
</div>
