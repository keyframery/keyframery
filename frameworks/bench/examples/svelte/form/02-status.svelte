<script lang="ts">
// Following the submission
// `onStatusChange` reports `submitting`, `success` and `error` with a reason. A rejected
// `submit` shows its message in `FormStatus`, read out as an alert.

import { Form, FormItem, FormLabel, FormMessage, FormStatus, FormSubmit } from "$lib/components/keyframery/form"
import { Textarea } from "$lib/components/keyframery/textarea"

let status = $state("idle")

function setStatus(next: typeof status | ((previous: typeof status) => typeof status)) {
  status = typeof next === "function" ? next(status) : next
}
</script>

<Form class="w-full max-w-[360px]" onStatusChange={(next) => setStatus(next)} submit={async () => {
        await new Promise((resolve) => setTimeout(resolve, 800))
        throw new Error("The kitchen closed for orders at 21:30. Try again tomorrow from 11:00.")
      }}>
  <FormItem name="note">
    <FormLabel>Note for the kitchen</FormLabel>
    <Textarea required defaultValue="No coriander, please." />
    <FormMessage />
  </FormItem>
  <div class="flex items-center gap-3">
    <FormSubmit pendingLabel="Sending" successLabel="Sent">Send order</FormSubmit>
    <span class="text-[12px] text-muted-foreground tabular-nums">{status}</span>
  </div>
  <FormStatus />
</Form>
