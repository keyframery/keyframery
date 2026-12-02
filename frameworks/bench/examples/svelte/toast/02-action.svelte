<script lang="ts">
// With an undo
// Give it an `action` for one quick follow-up, like undo. Hovering the stack pauses every toast's timer.

import { Button } from "$lib/components/keyframery/button"
import { createToaster, ToastRegion } from "$lib/components/keyframery/toast"

let toast = $state((() => createToaster())())
</script>

<Button variant="destructive" onclick={() =>
          toast("Email archived", {
            action: { label: "Undo", onAction: () => toast.success("Moved back to the inbox") },
          })}>Archive</Button>
<ToastRegion toaster={toast} />
