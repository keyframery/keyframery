<script lang="ts">
  /* A link inside Frontdesk drawn as text, such as a ticket number or contact name. */
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { cn } from "$lib/utils"

  import { linkLook } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"

  let { to, children, class: className, label }: { to: string; children: Snippet; class?: string; label?: string } = $props()
  const router = useRouter()
  let link = $derived(linkProps(router, to))
</script>

{#if router.canOpen(to)}
  <Button variant="ghost" size="sm" aria-label={label} class={cn(linkLook, "justify-start", className)} onclick={link.onclick}>
    {#snippet render({ props, state, children: content })}
      <a {...props} href={link.href}>{@render content?.(state)}</a>
    {/snippet}
    {@render children()}
  </Button>
{:else}
  <span class={className}>{@render children()}</span>
{/if}
