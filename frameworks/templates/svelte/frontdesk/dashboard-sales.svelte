<script lang="ts">
  import { Activity, BanknoteArrowUp, CalendarDays, ChartNoAxesCombined, FileText, Phone, Trophy } from "@lucide/svelte"

  import { ChartBar, ChartCursor, ChartGrid, ChartMarks, ChartPlot, ChartTick, ChartTooltip, ChartXAxis, ChartYAxis } from "$lib/components/keyframery/chart"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"

  import { salesData } from "./dashboard-sales"
  import { change, dashboardFormat, dashboardGrid, dashboardStack, Metrics, NoRecords, Panel, PanelLink, RecordLink, SeriesChart } from "./dashboard-widgets"
  import { translate, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import { type Period, useStore } from "./store.svelte"

  const ACTIVITY = {
    call: { label: "Call", icon: Phone },
    meeting: { label: "Meeting", icon: CalendarDays },
    note: { label: "Note", icon: FileText },
  } as const

  let { period }: { period: Period } = $props()
  const t = useT()
  const store = useStore()
  let state = $derived(store.state)
  let language = $derived(state.appearance.language)
  let format = $derived(dashboardFormat(language))
  let data = $derived(salesData(state, period))
  let stats = $derived([
    { label: t("Open pipeline"), value: data.pipeline, format: format.money, comparison: t("Current open deals"), icon: ChartNoAxesCombined },
    { label: t("Win rate"), value: data.winRate, format: format.percent, delta: change(data.winRate, data.winRateBefore), comparison: t("vs previous period"), icon: Trophy },
    { label: t("Closed-won value"), value: data.booked, format: format.money, delta: change(data.booked, data.bookedBefore), comparison: t("vs previous period"), icon: BanknoteArrowUp },
    { label: t("Weighted forecast"), value: data.weightedForecast, format: format.money, comparison: t("Through the next two months"), icon: Activity },
  ])
  let stageLabelGutter = $derived(language === "ar" ? "mr-20 sm:mr-24" : "mr-12 sm:mr-16")

  function formatCategory(label: string, index: number) {
    const stage = data.stages[index]
    return stage ? `${label} · ${format.number(stage.deals)}` : label
  }
</script>

<section aria-label={t("CRM / Sales")} class={dashboardStack}>
  <Metrics label={t("Sales metrics")} items={stats} />
  <div class={dashboardGrid}>
    <Panel title={t("Deals by stage")} description={t("Open pipeline by deal stage")} class={data.showTeam ? "lg:col-span-2" : "lg:col-span-3"}>
      {#snippet action()}<PanelLink to="/crm/deals">{t("All deals")}</PanelLink>{/snippet}
      <SeriesChart
        title={t("Deals by stage")}
        type="bar"
        orientation="horizontal"
        class="[--chart-height:12.5rem] sm:[--chart-height:15rem]"
        categoryGap={0.44}
        data={data.stages.map((stage) => ({ period: translate(language, stage.name), total: stage.total }))}
        config={{ total: { label: t("Open value"), color: "var(--chart-1)" } }}
        formatValue={format.money}
        {formatCategory}
        formatTick={language === "ar" ? (cents) => format.compact(cents / 100) : format.compactMoney}
      >
        {#snippet children()}
          <ChartYAxis class="text-end">
            {#snippet children({ ticks })}
              {#each ticks as { key, label } (key)}
                <ChartTick axis="y" value={key} class="justify-self-end text-[11px] leading-[1.3] text-muted-foreground tabular-nums">
                  <bdi>{label}</bdi>
                </ChartTick>
              {/each}
            {/snippet}
          </ChartYAxis>
          <ChartPlot pointsLabel={t("Data points")} class={stageLabelGutter}>
            {#snippet children()}
              <ChartGrid />
              <ChartCursor />
              <ChartMarks>
                {#snippet children({ barKeys })}
                  {#each barKeys as key, index (key)}
                    {@const stage = data.stages[index]}
                    {#if stage}
                      <ChartBar value={key} class="bg-[color:var(--fd-stage-color)]!"
                        style={`--fd-stage-color: color-mix(in oklab, var(--chart-1) ${55 + index * 15}%, var(--card))`}>
                        <bdi aria-hidden="true" class="absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap text-xs font-medium tabular-nums">
                          {format.compactMoney(stage.total)}
                        </bdi>
                      </ChartBar>
                    {/if}
                  {/each}
                {/snippet}
              </ChartMarks>
              <ChartTooltip totalLabel={t("Total")} />
            {/snippet}
          </ChartPlot>
          <ChartXAxis class={stageLabelGutter} />
        {/snippet}
      </SeriesChart>
      <ul role="list" aria-label={t("Deal counts by stage")} class="sr-only">
        {#each data.stages as stage (stage.id)}
          <li><bdi>{translate(language, stage.name)} · {format.number(stage.deals)}</bdi></li>
        {/each}
      </ul>
    </Panel>
    {#if data.showTeam}
      <Panel title={t("Sales leaderboard")} description={t("Booked revenue by owner in this period")}>
        {#if data.leaders.length}
          <ol class="divide-y divide-border">
            {#each data.leaders.slice(0, 5) as { member, won, total }, index (member.id)}
              <li class="grid grid-cols-[1rem_auto_minmax(0,1fr)_auto] items-center gap-2.5 py-3 first:pt-0 last:pb-0">
                <span class="text-end text-[12px] text-muted-foreground tabular-nums">{format.number(index + 1)}</span>
                <PersonAvatar person={member} />
                <div class="min-w-0">
                  <span class="block truncate font-medium" title={member.name}>{member.name}</span>
                  <span class="text-[12px] text-muted-foreground tabular-nums">{format.number(won)} {t(won === 1 ? "deal won" : "deals won")}</span>
                </div>
                <span class="text-end font-medium tabular-nums">{format.money(total)}</span>
              </li>
            {/each}
          </ol>
        {:else}
          <NoRecords>{t("No deals were won in this period.")}</NoRecords>
        {/if}
      </Panel>
    {/if}
  </div>
  <div class={dashboardGrid}>
    <Panel title={t("Sales forecast")} description={t("Open deals by close month, weighted by probability")} class="lg:col-span-2">
      <SeriesChart
        title={t("Sales forecast")}
        type="bar"
        data={data.forecast.map((row) => ({ ...row, period: format.month(row.month) }))}
        config={{ total: { label: t("Open value"), color: "var(--chart-2)" }, weighted: { label: t("Weighted value"), color: "var(--chart-1)" } }}
        formatValue={format.money}
        formatTick={format.compactMoney}
      />
    </Panel>
    <Panel title={t("Recent activities")} description={t("Calls, meetings and notes in this period")}>
      {#snippet action()}<PanelLink to="/crm/activities">{t("All activities")}</PanelLink>{/snippet}
      {#if data.activities.length}
        <ul class="divide-y divide-border">
          {#each data.activities.slice(0, 5) as entry (entry.id)}
            {@const kind = ACTIVITY[entry.type]}
            {@const Glyph = kind.icon}
            {@const owner = data.team.find((member) => member.id === entry.ownerId)}
            <li>
              <Item class="px-0 py-2.5" size="sm">
                <ItemMedia variant="icon" class="size-8"><Glyph {...icon} /></ItemMedia>
                <ItemContent class="min-w-0 gap-0.5">
                  <ItemTitle class="min-w-0"><RecordLink to={`/crm/activities/${entry.id}`}>{entry.title}</RecordLink></ItemTitle>
                  <ItemDescription class="text-[12px]">{t(kind.label)} · {format.day(entry.createdAt)}{owner ? ` · ${owner.name}` : ""}</ItemDescription>
                </ItemContent>
              </Item>
            </li>
          {/each}
        </ul>
      {:else}
        <NoRecords>{t("No activities in this period.")}</NoRecords>
      {/if}
    </Panel>
  </div>
</section>
