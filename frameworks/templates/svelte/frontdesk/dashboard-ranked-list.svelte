<script lang="ts">
  import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "$lib/components/keyframery/meter"

  import NoRecords from "./dashboard-no-records.svelte"
  import { type RankedItem, share, useDashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"

  let { items, total, format, top = 6 }: {
    items: RankedItem[]
    total: number
    format?: (n: number) => string
    top?: number
  } = $props()
  const t = useT()
  const formats = useDashboardFormat()
  let visible = $derived(items.slice(0, top))
</script>

{#if visible.length === 0}
  <NoRecords>{t("No data in this period.")}</NoRecords>
{:else}
  <ul class="flex flex-col gap-4">
    {#each visible as { label, value } (label)}
      <li>
        <Meter {value} max={Math.max(1, total, value)} aria-label={label} locale={formats().locale} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
          <MeterLabel class="truncate text-[13px] font-medium" title={label}><bdi>{label}</bdi></MeterLabel>
          <div class="flex items-baseline gap-2 text-[12px] tabular-nums">
            <span class="text-muted-foreground">{(format ?? formats().number)(value)}</span>
            <span class="min-w-[2.5rem] text-end font-medium">{formats().percent(share(value, total))}</span>
          </div>
          <MeterTrack class="col-span-2 [--meter-fill:var(--chart-1)]"><MeterIndicator /></MeterTrack>
        </Meter>
      </li>
    {/each}
  </ul>
{/if}
