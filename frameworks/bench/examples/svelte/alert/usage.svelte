<script lang="ts">
import { CircleAlert } from "@lucide/svelte"
import { Alert, AlertDescription, AlertTitle } from "$lib/components/keyframery/alert"
</script>

<Alert>
  <CircleAlert />
  <AlertTitle>Heads up</AlertTitle>
  <AlertDescription>Your card expires at the end of the month.</AlertDescription>
</Alert>
