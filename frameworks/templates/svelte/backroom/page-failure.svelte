<script lang="ts">
  import { untrack } from "svelte"
  import { ErrorPage } from "./errors"

  let { path, reset }: { path: () => string; reset: () => void } = $props()
  const failedPath = untrack(() => path())
  $effect(() => {
    if (path() !== failedPath) reset()
  })
</script>

<ErrorPage code="500" onRetry={reset} />
