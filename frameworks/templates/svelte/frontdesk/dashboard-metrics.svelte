<script lang="ts">
  import { ArrowUpRight } from "@lucide/svelte"

  import { Sparkline } from "$lib/components/keyframery/sparkline"
  import { Roll, Stat, StatChart, StatComparison, StatDelta, StatGroup, StatIcon, StatLabel, StatValue } from "$lib/components/keyframery/stat"

  import { type Metric, useDashboardFormat } from "./dashboard-widgets"
  import { useT } from "./i18n"
  import { icon } from "./kit"

  let { label, items }: { label: string; items: Metric[] } = $props()
  const t = useT()
  const format = useDashboardFormat()
</script>

<StatGroup aria-label={label} style={`--stat-group-columns:${Math.max(1, items.length)}`}>
  {#each items as item (item.label)}
    {@const Glyph = item.icon}
    <Stat label={item.label} value={item.value} formatValue={item.format} delta={item.delta} downIsGood={item.downIsGood}>
      <StatLabel class="whitespace-normal">{item.label}</StatLabel>
      <StatIcon class="-me-1 ms-auto rtl:mr-0 rtl:ml-0"><Glyph {...icon} /></StatIcon>
      <StatValue>
        {#snippet children(point)}<bdi dir="ltr"><Roll text={point.text} /></bdi>{/snippet}
      </StatValue>
      {#if item.delta != null}
        <StatDelta>
          {#snippet children(state)}
            <ArrowUpRight aria-hidden="true" />
            <span class="sr-only">{state.trend === "up" ? t("Increase") : state.trend === "down" ? t("Decrease") : t("No change")} </span>
            <bdi dir="ltr"><Roll text={format().percent(Math.abs(item.delta ?? 0))} /></bdi>
          {/snippet}
        </StatDelta>
      {/if}
      {#if item.comparison}<StatComparison class="whitespace-normal">{item.comparison}</StatComparison>{/if}
      {#if item.series}
        <StatChart>
          <Sparkline type={item.series.type ?? "area"} data={item.series.data} labels={item.series.labels} label={item.series.label ?? item.label} formatValue={item.format} downIsGood={item.downIsGood} />
        </StatChart>
      {/if}
    </Stat>
  {/each}
</StatGroup>
