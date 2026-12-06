<script lang="ts">
  import type { Snippet } from "svelte"

  import { provideAsk } from "./ask.svelte"
  import AskPointer from "./ask-pointer.svelte"
  import AskWidget from "./ask-widget.svelte"

  let { endpoint, children }: { endpoint: string | null; children: Snippet } = $props()
  // One Ask session per mount; the endpoint is read live, so public pages turn Ask off without losing the thread.
  provideAsk(() => endpoint)
</script>

{@render children()}
<AskWidget />
<AskPointer />
