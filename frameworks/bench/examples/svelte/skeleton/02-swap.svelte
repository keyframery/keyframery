<script lang="ts">
  // Swap to the content
  import { Button } from "$lib/components/keyframery/button"
  import { Skeleton, SkeletonSwap } from "$lib/components/keyframery/skeleton"

  let loading = $state(true)
  $effect(() => {
    if (!loading) return
    const timer = setTimeout(() => (loading = false), 1500)
    return () => clearTimeout(timer)
  })
</script>

<div class="flex w-full max-w-[300px] flex-col gap-4">
  <SkeletonSwap {loading}>
    {#snippet fallback()}
      <div class="space-y-2">
        <Skeleton class="h-4 w-36" />
        <Skeleton class="h-3 w-52" />
      </div>
    {/snippet}
    <div class="space-y-1">
      <div class="text-[14px] font-semibold">Maya Chen</div>
      <div class="text-[13px] text-muted-foreground">Product designer in Lisbon</div>
    </div>
  </SkeletonSwap>
  <Button size="sm" class="self-start" disabled={loading} onclick={() => (loading = true)}>Reload</Button>
</div>
