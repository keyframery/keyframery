<script lang="ts">
  // After a search
  import { SearchX } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  let query = $state("velvet")
</script>

{#if query}
  <Empty announce class="max-w-[420px]">
    <EmptyHeader>
      <EmptyMedia variant="icon"><SearchX /></EmptyMedia>
      <EmptyTitle>No fabrics match “{query}”</EmptyTitle>
      <EmptyDescription>Check the spelling, or look through the swatch book by colour.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent><Button size="sm" onclick={() => (query = "")}>Clear search</Button></EmptyContent>
  </Empty>
{:else}
  <p class="text-[13px] text-muted-foreground">All 112 fabrics</p>
{/if}
