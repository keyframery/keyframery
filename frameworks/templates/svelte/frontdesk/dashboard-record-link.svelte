<script lang="ts">
  import type { Snippet } from "svelte"

  import { InlineLink } from "./kit"

  let { to, children }: { to: string; children: Snippet } = $props()
</script>

<InlineLink {to} class="block max-w-full truncate text-start text-[13px]">
  <span class="block truncate">{@render children()}</span>
</InlineLink>
