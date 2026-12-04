<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import type { Review } from "./data"
  import { reviewState } from "./store.svelte"

  let { review }: { review: Review } = $props()
  let status = $derived(reviewState(review))
</script>

{#if status === "hidden"}
  <Badge variant="outline" class="text-muted-foreground">Hidden</Badge>
{:else if status === "needs_reply"}
  <Badge variant="outline">
    <span aria-hidden="true" class="size-1.5 rounded-full bg-[var(--chart-4)]"></span>
    Needs reply
  </Badge>
{:else}
  <Badge variant="secondary">Published</Badge>
{/if}
