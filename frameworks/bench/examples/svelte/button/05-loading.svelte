<script lang="ts">
// Loading
// Return a promise from `onClick` and the button shows a spinner until it settles. Screen readers hear `pendingAnnouncement`.

import { Button } from "$lib/components/keyframery/button"

const save = () => new Promise((resolve) => setTimeout(resolve, 1600))
</script>

<Button variant="primary" onclick={save} pendingAnnouncement="Saving">Save changes</Button>
