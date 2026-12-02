<script lang="ts">
// Opening hours
// `hourCycle={12}` shows AM and PM. `min` on the closing time keeps it after the opening time.

import { TimeInput } from "$lib/components/keyframery/time-input"
</script>

<div class="flex items-center gap-2 text-[13px]">
  <TimeInput hourCycle={12} defaultValue="08:00" aria-label="Opens" />
  <span class="text-muted-foreground">to</span>
  <TimeInput hourCycle={12} defaultValue="17:30" min="08:00" aria-label="Closes" />
</div>
