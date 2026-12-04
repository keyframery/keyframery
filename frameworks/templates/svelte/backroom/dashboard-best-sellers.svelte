<script lang="ts">
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Item, type ItemProps } from "$lib/components/keyframery/item"
  import { Skeleton } from "$lib/components/keyframery/skeleton"
  import { Sparkline } from "$lib/components/keyframery/sparkline"
  import { moneyWhole, plural } from "./format"
  import { linkProps, useRouter } from "./router.svelte"
  import type { overview, Period } from "./store.svelte"

  let { rows, labels, period, loading }: {
    rows: ReturnType<typeof overview>["bestSellers"]
    labels: string[]
    period: Period
    loading: boolean
  } = $props()

  const router = useRouter()
  /* Group a period's units into about ten bars so the short chart doesn't read as slivers. */
  const BEST_SELLER_BARS = 10
  const grouped = (values: number[], step: number) => Array.from({ length: Math.ceil(values.length / step) }, (_, i) => values.slice(i * step, i * step + step).reduce((a, b) => a + b, 0))
  let step = $derived(Math.max(1, Math.ceil(labels.length / BEST_SELLER_BARS)))
  type ItemRender = Parameters<NonNullable<ItemProps["render"]>>[0]
</script>

<Card class="min-w-0">
  <CardHeader>
    <CardTitle>Best sellers</CardTitle>
    <CardDescription>Prints by units sold, last {period} days</CardDescription>
  </CardHeader>
  <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.5rem)]">
    <ol class="flex flex-col" aria-label="Best sellers">
      {#each rows as row, i (row.product.id)}
        {@const to = `/products/${row.product.id}`}
        {@const link = linkProps(router, to)}
        {@const isLink = router.exists(to)}
        {#snippet renderLink({ props, children, state }: ItemRender)}
          <a {...props} href={link.href} aria-label={`${row.product.name}, ${plural(row.units, "unit")}`}>{@render children?.(state)}</a>
        {/snippet}
        <li>
          <Item size="sm" class="gap-3 rounded-[10px] px-2 py-2" onclick={isLink ? link.onclick : undefined} render={isLink ? renderLink : undefined}>
            <span class="w-3 shrink-0 text-center text-[12px] text-muted-foreground tabular-nums">{i + 1}</span>
            <img src={row.product.photo} alt="" class="size-10 shrink-0 rounded-[9px] object-cover shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]" />
            <span class="flex min-w-0 flex-1 flex-col gap-1">
              <span class="truncate text-[13px] leading-none font-medium">{row.product.name}</span>
              <span class="truncate text-[12px] leading-none text-muted-foreground tabular-nums">
                {#if loading}<Skeleton class="h-3 w-16" />{:else}{`${plural(row.units, "unit")} · ${moneyWhole(row.revenue)}`}{/if}
              </span>
            </span>
            <span class="w-24 shrink-0">
              {#if !loading}
                <Sparkline
                  type="bar"
                  data={grouped(row.perBucket, step)}
                  labels={labels.filter((_, index) => index % step === 0)}
                  label={`${row.product.name}, units per ${step > 1 ? `${step} ${period === 90 ? "weeks" : "days"}` : period === 90 ? "week" : "day"}`}
                  period={`last ${period} days`}
                  formatValue={(v) => plural(v, "unit")}
                  class="[--sparkline-height:1.75rem]"
                />
              {/if}
            </span>
          </Item>
        </li>
      {/each}
    </ol>
  </CardContent>
</Card>
