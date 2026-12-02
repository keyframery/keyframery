<script lang="ts">
// Basic
// Arrow keys move the choice within the group. Wrap each radio in a `label`.

import { Radio, RadioGroup } from "$lib/components/keyframery/radio"
</script>

<RadioGroup aria-label="Notifications" defaultValue="mentions" class="text-[13px]">
  <label class="flex items-center gap-2.5">
    <Radio value="all" />
    Everything
  </label>
  <label class="flex items-center gap-2.5">
    <Radio value="mentions" />
    Only mentions
  </label>
  <label class="flex items-center gap-2.5">
    <Radio value="none" />
    Nothing
  </label>
</RadioGroup>
