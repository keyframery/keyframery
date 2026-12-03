<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"
  import { plural } from "./format"
  import { useStore } from "./store.svelte"
  import Stars from "./review-stars.svelte"
  import { shown, starsLabel } from "./review-format"

  let { onStars }: { onStars: (stars: number) => void } = $props()
  const store = useStore()
  let list = $derived(shown(store.state))
  let average = $derived(list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0)
  let most = $derived(Math.max(1, ...[1, 2, 3, 4, 5].map((n) => list.filter((r) => r.rating === n).length)))
</script>

<Card class="py-5">
  <CardContent class="grid items-center gap-x-10 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]">
    <div class="flex flex-col gap-2 sm:pe-10 sm:shadow-[1px_0_0_var(--border)] rtl:sm:shadow-[-1px_0_0_var(--border)]">
      <span class="text-[13px] text-muted-foreground">Average rating</span>
      <span class="flex items-baseline gap-2">
        <span class="text-[32px] leading-none font-semibold tracking-tight tabular-nums">{average.toFixed(1)}</span>
        <span class="text-[13px] text-muted-foreground">out of 5</span>
      </span>
      <Stars value={average} size="md" class="-ms-px" />
      <span class="text-[12px] text-muted-foreground">From {plural(list.length, "review")} shown in the shop</span>
    </div>
    <ul class="flex flex-col gap-1" aria-label="Reviews by stars">
      {#each [5, 4, 3, 2, 1] as n (n)}
        {@const count = list.filter((r) => r.rating === n).length}
        <li>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Show ${starsLabel(n)} reviews, ${count}`}
            onclick={() => onStars(n)}
            class="h-7 w-full justify-start gap-3 rounded-[8px] bg-none! px-2 font-normal shadow-none! dark:bg-none! dark:shadow-none! not-data-disabled:hover:bg-foreground/[0.04]!"
          >
            <span class="w-12 shrink-0 text-start text-[12px] text-muted-foreground tabular-nums">{starsLabel(n)}</span>
            <Meter value={count} max={most} aria-label={`${starsLabel(n)}, ${count} reviews`} class="min-w-0 flex-1">
              <MeterTrack class="h-1.5">
                <MeterIndicator />
              </MeterTrack>
            </Meter>
            <span class="w-6 shrink-0 text-end text-[12px] tabular-nums">{count}</span>
          </Button>
        </li>
      {/each}
    </ul>
  </CardContent>
</Card>
