<script lang="ts">
  import type { Snippet } from "svelte"

  import { InlineLink } from "./kit"
  import { useRouter } from "./router.svelte"

  let { to, children }: { to: string; children: Snippet } = $props()
  const router = useRouter()
</script>

{#if router.canOpen(to) && router.isReady(to)}
  <InlineLink {to} class="block max-w-full truncate text-start text-[13px]">
    <span class="block truncate">{@render children()}</span>
  </InlineLink>
{:else}
  <span class="block truncate text-[13px]">{@render children()}</span>
{/if}
