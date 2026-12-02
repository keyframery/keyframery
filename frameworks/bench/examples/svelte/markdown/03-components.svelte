<script lang="ts">
  // Your own elements
  // Each replacement snippet gets the attributes and the content of that element.
  import { Markdown } from "$lib/components/keyframery/markdown"
  import type { Snippet } from "svelte"

  const content = "Your refund is on its way. Track it in [your orders](#orders) or reply here with the order number."
</script>

{#snippet link(props: Record<string, unknown>, children: Snippet)}
  <a {...props} class="font-medium text-primary">{@render children()}</a>
{/snippet}

<Markdown class="max-w-[380px]" components={{ a: link }} {content} />
