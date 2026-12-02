<script lang="ts">
// In a button
// Put it in the button while the work runs. It pops in, and `label` tells screen readers what is happening.

import { Button } from "$lib/components/keyframery/button"
import { Spinner } from "$lib/components/keyframery/spinner"

let sending = $state(false)

function setSending(next: typeof sending | ((previous: typeof sending) => typeof sending)) {
  sending = typeof next === "function" ? next(sending) : next
}
</script>

<Button variant="primary" onclick={() => {
        setSending(true)
        setTimeout(() => setSending(false), 2000)
      }}>
  {#if sending}
    <Spinner size="sm" label="Sending invoice" />
  {/if}
  {sending ? "Sending" : "Send invoice"}
</Button>
