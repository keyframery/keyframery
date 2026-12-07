<script lang="ts">
  /* Chart measures its plot and thins the labels at narrow widths. A class replaces the default height, as in React.
     The legend and the category column of the chart's table are named in the reader's language. */
  import { Chart, ChartCursor, ChartGrid, ChartLegend, ChartMarks, ChartPlot, ChartTooltip, ChartXAxis, ChartYAxis, type ChartConfig, type ChartProps } from "$lib/components/keyframery/chart"

  import NoRecords from "./dashboard-no-records.svelte"
  import { useDashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"

  let { title, data = [], formatTick, categoryKey = "period", config, children: content, class: className, ...props }: ChartProps & { title: string } = $props()
  const t = useT()
  const format = useDashboardFormat()
  let named = $derived<ChartConfig>({
    ...config,
    [categoryKey]: config?.[categoryKey] ?? { label: t(categoryKey === "period" ? "Reporting period" : "Category") },
  })
</script>

{#if data.length === 0}
  <NoRecords>{t("No data in this period.")}</NoRecords>
{:else}
  <Chart
    aria-label={title}
    dir="ltr"
    {categoryKey}
    config={named}
    {data}
    formatTick={formatTick ?? format().compact}
    {...props}
    class={className ?? "[--chart-height:14rem] sm:[--chart-height:18rem]"}
  >
    {#snippet children(state)}
      {#if content}
        {@render content(state)}
      {:else}
        {#if state.series.length > 1}<ChartLegend aria-label={t("Series")} />{/if}
        <ChartYAxis />
        <ChartPlot pointsLabel={t("Data points")}>
          <ChartGrid /><ChartCursor /><ChartMarks /><ChartTooltip totalLabel={t("Total")} />
        </ChartPlot>
        <ChartXAxis />
      {/if}
    {/snippet}
  </Chart>
{/if}
