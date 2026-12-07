<script lang="ts">
  /* React's PageErrorBoundary fallback: the 500 page, cleared when the address changes or on Try again. */
  import { untrack } from "svelte"

  import { ErrorPage } from "./errors"

  let { path, reset }: { path: () => string; reset: () => void } = $props()
  const failedPath = untrack(() => path())
  $effect(() => {
    if (path() !== failedPath) reset()
  })
</script>

<ErrorPage code="500" onRetry={reset} />
