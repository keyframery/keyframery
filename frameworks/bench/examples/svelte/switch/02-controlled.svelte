<script lang="ts">
// Controlled
// Pass `checked` and `onCheckedChange` to drive something else with it.

import { Switch } from "$lib/components/keyframery/switch"

let on = $state(false)

function setOn(next: typeof on | ((previous: typeof on) => typeof on)) {
  on = typeof next === "function" ? next(on) : next
}
</script>

<div class="flex flex-col items-center gap-3">
  <label class="flex items-center gap-3 text-[13px] font-medium">
    <Switch checked={on} onCheckedChange={setOn} />
    Focus mode
  </label>
  <span class="text-[12px] text-muted-foreground">{on ? "Notifications are paused." : "You'll get notifications."}</span>
</div>
