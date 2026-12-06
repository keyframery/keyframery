<script lang="ts">
  import type { Snippet } from "svelte"

  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  let { to, children }: { to: string; children: Snippet } = $props()
  const router = useRouter()
</script>

{#if router.canOpen(to) && router.isReady(to)}
  <LinkButton size="sm" link={linkProps(router, to)}>{@render children()}</LinkButton>
{/if}
