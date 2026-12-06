<script lang="ts">
  /* Chart measures its plot and thins the labels at narrow widths. A class replaces the default height, as in React. */
  import { Chart, type ChartProps } from "$lib/components/keyframery/chart"

  import NoRecords from "./dashboard-no-records.svelte"
  import { useDashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"

  let { title, data = [], formatTick, class: className, ...props }: ChartProps & { title: string } = $props()
  const t = useT()
  const format = useDashboardFormat()
</script>

{#if data.length === 0}
  <NoRecords>{t("No data in this period.")}</NoRecords>
{:else}
  <Chart
    aria-label={title}
    dir="ltr"
    categoryKey="period"
    {data}
    formatTick={formatTick ?? format().compact}
    {...props}
    class={className ?? "[--chart-height:14rem] sm:[--chart-height:18rem]"}
  />
{/if}
