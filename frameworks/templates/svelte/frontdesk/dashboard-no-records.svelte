<script lang="ts">
  import type { Snippet } from "svelte"

  let { children }: { children: Snippet } = $props()
</script>

<p class="py-4 text-[13px] text-muted-foreground">{@render children()}</p>
