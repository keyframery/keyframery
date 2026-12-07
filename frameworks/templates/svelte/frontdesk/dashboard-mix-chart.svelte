<script lang="ts">
  import { Chart, ChartCenter, ChartLegend, ChartMarks, ChartPlot, ChartTooltip, type ChartConfig } from "$lib/components/keyframery/chart"
  import { Roll } from "$lib/components/keyframery/stat"

  import NoRecords from "./dashboard-no-records.svelte"
  import { type RankedItem, useDashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"

  let { title, items, format }: {
    title: string
    items: RankedItem[]
    format?: (n: number) => string
  } = $props()
  const t = useT()
  const formats = useDashboardFormat()
  let slices = $derived(items.filter(({ value }) => value > 0))
  let config = $derived.by(() => {
    const config: ChartConfig = { label: { label: t("Category") }, value: { label: title } }
    for (const [index, item] of slices.entries()) {
      config[item.label] = { label: item.label, color: `var(--chart-${index % 5 + 1})` }
    }
    return config
  })
</script>

{#if !slices.length}
  <NoRecords>{t("No data in this period.")}</NoRecords>
{:else}
  <Chart aria-label={title} type="donut" data={slices.map((item) => ({ ...item }))} {config} categoryKey="label" formatValue={format ?? formats().number} class="[--chart-height:13rem]">
    <ChartLegend aria-label={t("Series")} />
    <ChartPlot pointsLabel={t("Data points")}>
      <ChartMarks />
      <ChartCenter dir="ltr">
        {#snippet children(point)}<Roll text={point.text} /><span dir="auto">{point.label ?? t("Total")}</span>{/snippet}
      </ChartCenter>
      <ChartTooltip totalLabel={t("Total")} />
    </ChartPlot>
  </Chart>
{/if}
