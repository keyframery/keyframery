<script lang="ts">
  import { Activity, Eye, MousePointer2, UserRoundPlus } from "@lucide/svelte"

  import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "$lib/components/keyframery/meter"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { analyticsData, dimensionLabel, FUNNEL } from "./dashboard-analytics"
  import { change, dashboardFormat, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, RankedList, SeriesChart, share, sum } from "./dashboard-widgets"
  import { useT } from "./i18n"
  import { type Period, useStore } from "./store.svelte"

  let { period }: { period: Period } = $props()
  const t = useT()
  const store = useStore()
  let state = $derived(store.state)
  let format = $derived(dashboardFormat(state.appearance.language))
  let data = $derived(analyticsData(state, period))
  let { totals, before } = $derived(data)
  let labels = $derived(data.buckets.map((row) => format.day(row.date)))
  let guide = $derived(t("vs previous period"))
  let activation = $derived(share(totals.activated, totals.signups))
  let stats = $derived([
    { label: t("Visitors"), value: totals.visitors, format: format.number, delta: change(totals.visitors, before.visitors), icon: MousePointer2, series: { labels, data: data.buckets.map((row) => row.visitors) } },
    { label: t("Page views"), value: totals.views, format: format.number, delta: change(totals.views, before.views), icon: Eye, series: { labels, data: data.buckets.map((row) => row.views) } },
    { label: t("Signups"), value: totals.signups, format: format.number, delta: change(totals.signups, before.signups), icon: UserRoundPlus, series: { labels, data: data.buckets.map((row) => row.signups) } },
    { label: t("Activation rate"), value: activation, format: format.percent, delta: change(activation, share(before.activated, before.signups)), icon: Activity, series: { labels, data: data.buckets.map((row) => share(row.activated, row.signups)) } },
  ].map((item) => ({ ...item, comparison: guide })))
  let weeks = $derived(Array.from({ length: Math.max(0, ...data.cohorts.map((row) => row.weeks.length)) }, (_, index) => index))
</script>

<section aria-label={t("Analytics")} class={dashboardStack}>
  <Metrics label={t("Acquisition metrics")} items={stats} />
  <div class={dashboardGrid}>
    <Panel title={t("Traffic")} description={t("Visits and page views across the reporting period")} class="lg:col-span-2">
      <SeriesChart
        title={t("Traffic")}
        type="area"
        data={data.buckets.map((row, index) => ({ period: labels[index], visitors: row.visitors, views: row.views }))}
        config={{
          views: { label: t("Page views"), color: "var(--chart-2)" },
          visitors: { label: t("Visitors"), color: "var(--chart-1)" },
        }}
        formatValue={format.number}
      />
    </Panel>
    <Panel title={t("Signup funnel")} description={t("Conversion from first visit to paid plan")}>
      <ol class="flex flex-col gap-4">
        {#each FUNNEL as { key, label }, i (key)}
          {@const value = totals[key]}
          <li>
            <Meter value={value} max={Math.max(1, totals.visitors, value)} aria-label={t(label)} locale={format.locale} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2">
              <MeterLabel class="text-[13px] font-medium"><span aria-hidden="true" class="me-2 text-muted-foreground">{format.number(i + 1)}</span>{t(label)}</MeterLabel>
              <span class="flex items-baseline gap-2 text-[12px] tabular-nums">
                <bdi class="text-muted-foreground">{format.number(value)}</bdi>
                <bdi>{format.percent(share(value, totals.visitors))}</bdi>
              </span>
              <MeterTrack class="col-span-2"><MeterIndicator class="bg-[var(--chart-1)]" /></MeterTrack>
            </Meter>
          </li>
        {/each}
      </ol>
    </Panel>
  </div>
  <Panel title={t("Retention cohorts")} description={t("Weekly return rate by signup month")}>
    {#if data.cohorts.length === 0}
      <NoRecords>{t("No cohorts recorded yet.")}</NoRecords>
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll the cohort table.) -->
      <div role="region" aria-label={t("Retention cohorts")} tabindex="0" class="max-w-full overflow-x-auto rounded-[8px] focus-visible:outline-2 focus-visible:outline-ring [&>[data-slot=table-container]]:w-max [&>[data-slot=table-container]]:min-w-full">
        <Table aria-label={t("Retention cohorts")} class="w-full min-w-[32rem] [--table-height:2.5rem] [--table-padding:0.4rem]">
          <TableHeader>
            <TableRow>
              <TableHead class="text-start">{t("Signup month")}</TableHead>
              <TableHead class="text-end">{t("Accounts")}</TableHead>
              {#each weeks as week (week)}<TableHead class="text-center">{t("Week")} {format.number(week)}</TableHead>{/each}
            </TableRow>
          </TableHeader>
          <TableBody>
            {#each data.cohorts as cohort (cohort.month)}
              <TableRow>
                <TableCell class="text-start font-medium">
                  {#snippet render({ props })}<th {...props} scope="row">{format.month(cohort.month)}</th>{/snippet}
                </TableCell>
                <TableCell class="text-end text-muted-foreground">{format.number(cohort.size)}</TableCell>
                {#each weeks as week (week)}
                  {@const rate = cohort.weeks[week]}
                  <TableCell class="text-center">
                    {#if rate == null}
                      <span class="text-muted-foreground">—</span>
                    {:else}
                      <span class="block rounded-[6px] px-2 py-1" style:background={`color-mix(in oklab, var(--chart-1) ${Math.min(32, 8 + rate * .24)}%, transparent)`}>
                        {format.percent(rate / 100)}
                      </span>
                    {/if}
                  </TableCell>
                {/each}
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    {/if}
  </Panel>
  <div class="grid gap-[var(--fd-gap)] lg:grid-cols-2">
    {#each data.dimensions as { key, label, rows: stored } (key)}
      {@const rows = stored.map((row) => ({ ...row, label: dimensionLabel(row.label, t.language) }))}
      <Panel title={t(label)} description={t(key === "pages" ? "Page views in this period" : "Visits in this period")}>
        {#if key === "devices"}
          <MixChart title={t(label)} items={rows} />
        {:else}
          <RankedList items={rows} total={sum(rows, (row) => row.value)} />
        {/if}
      </Panel>
    {/each}
  </div>
</section>
