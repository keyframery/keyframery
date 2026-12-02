<script lang="ts">
// Types
// `toast.success`, `toast.error` and plain `toast`. Each gets its own mark, drawn as it arrives.

import { Button } from "$lib/components/keyframery/button"
import { createToaster, ToastRegion } from "$lib/components/keyframery/toast"

let toast = $state((() => createToaster())())
</script>

<div class="flex flex-wrap justify-center gap-2">
  <Button onclick={() => toast("Draft saved")}>Default</Button>
  <Button onclick={() => toast.success("Payment sent", { description: "£48.00 to Maya Chen" })}>Success</Button>
  <Button onclick={() => toast.error("Couldn't upload", { description: "The file is over 10 MB." })}>Error</Button>
  <ToastRegion toaster={toast} />
</div>
