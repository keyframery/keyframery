<script lang="ts">
// With a label
// Put a `SeparatorLabel` between two separators for an “or” line.

import { Button } from "$lib/components/keyframery/button"
import { Separator, SeparatorLabel } from "$lib/components/keyframery/separator"
</script>

<div class="flex w-full max-w-[280px] flex-col gap-3">
  <Button variant="primary">Continue with Google</Button>
  <div class="flex items-center">
    <Separator decorative />
    <SeparatorLabel>or</SeparatorLabel>
    <Separator decorative />
  </div>
  <Button>Continue with email</Button>
</div>
