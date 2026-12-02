<script lang="ts">
// While something runs
// `toast.promise` shows a loading toast, then turns it into success or error when the promise settles.

import { Button } from "$lib/components/keyframery/button"
import { createToaster, ToastRegion } from "$lib/components/keyframery/toast"

const publish = () => new Promise((resolve) => setTimeout(resolve, 1800))

let toast = $state((() => createToaster())())
</script>

<Button variant="primary" onclick={() => toast.promise(publish, { loading: "Publishing…", success: "Published", error: "Couldn't publish" })}>Publish</Button>
<ToastRegion toaster={toast} side="top" align="center" />
