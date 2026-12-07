<script lang="ts">
  import { CalendarDays, CircleDollarSign, ListChecks, Ticket, TrendingUp } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { TODAY } from "./data"
  import { overviewData } from "./dashboard-overview"
  import { change, dashboardFormat, dashboardGrid, dashboardStack, type Metric, Metrics, NoRecords, Panel, PanelLink, RecordLink, SeriesChart, sum } from "./dashboard-widgets"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { can, type Period, useStore } from "./store.svelte"

  let { period }: { period: Period } = $props()
  const t = useT()
  const store = useStore()
  let state = $derived(store.state)
  let format = $derived(dashboardFormat(state.appearance.language))
  let data = $derived(overviewData(state, period))
  let crm = $derived(can(state, "crm:read"))
  let billing = $derived(can(state, "billing:read"))
  let tasks = $derived(can(state, "tasks:read"))
  let taskWrite = $derived(can(state, "tasks:write"))
  let calendar = $derived(can(state, "calendar:read"))
  let support = $derived(can(state, "support:read"))
  let projectNames = $derived(new Map(can(state, "projects:read") ? state.projects.map((project) => [project.id, project.name]) : []))
  let stages = $derived(data.buckets.map((bucket) => format.day(bucket.day)))
  let months = $derived(data.history.map((row) => format.month(row.month)))
  let days = $derived(data.daily.map((row) => format.day(row.day)))
  let stats = $derived.by(() => {
    const stats: Metric[] = []
    if (crm) stats.push({
      label: t("Pipeline created"), value: data.pipeline, format: format.money, icon: TrendingUp,
      delta: change(data.pipeline, sum(data.before, ({ value }) => value)), comparison: t("vs previous period"),
      series: { labels: stages, data: data.buckets.map(({ amount }) => amount) },
    })
    if (billing) stats.push({
      label: t("Monthly recurring revenue"), value: data.mrr, format: format.money, icon: CircleDollarSign,
      delta: change(data.mrr, data.history.at(-2)?.mrr ?? 0), comparison: t("vs prior month"),
      series: { labels: months, data: data.history.map(({ mrr }) => mrr) },
    })
    if (tasks) stats.push({
      label: t("My open tasks"), value: data.remaining, format: format.number, icon: ListChecks, comparison: t("Assigned to you"),
      series: {
        type: "bar", label: t("Open tasks by due date"),
        labels: [t("Overdue"), t("Today"), t("Next 7 days"), t("Later or undated")], data: data.taskBuckets,
      },
    })
    if (support) stats.push({
      label: t("Open tickets"), value: data.tickets.length, format: format.number, icon: Ticket, comparison: t("Open and pending"),
      series: { label: t("Tickets opened per day"), labels: days, data: data.daily.map(({ ticketsOpened }) => ticketsOpened) },
    })
    return stats
  })
</script>

<section aria-label={t("Overview")} class={dashboardStack}>
  {#if stats.length > 0}<Metrics label={t("Workspace metrics")} items={stats} />{/if}
  {#if !stats.length && !calendar}
    <Panel title={t("Today")} description={format.today(TODAY)}>
      <NoRecords>{t("No workspace widgets are available for your role.")}</NoRecords>
    </Panel>
  {/if}
  {#if crm || billing}
    <div class={crm && billing ? dashboardGrid : "grid"}>
      {#if crm}
        <Panel title={t("New deal value")} description={t("Deals created in the reporting period")} class={billing ? "lg:col-span-2" : ""}>
          <SeriesChart
            title={t("New deal value")}
            type="bar"
            stacked
            class="[--chart-height:14rem] sm:[--chart-height:16.75rem]"
            data={data.buckets.map((bucket, i) => ({ period: stages[i], open: bucket.open, won: bucket.won, lost: bucket.lost }))}
            config={{
              open: { label: t("Open"), color: "color-mix(in oklab, var(--chart-1) 46%, var(--card))" },
              won: { label: t("Won"), color: "var(--chart-1)" },
              lost: { label: t("Lost"), color: "var(--chart-4)" },
            }}
            formatValue={format.money}
            formatTick={format.compactMoney}
          />
        </Panel>
      {/if}
      {#if billing}
        <Panel title={t("Recurring revenue trend")} description={t("Six months of subscriptions")}>
          <div class="flex items-baseline justify-between gap-3 border-b border-border pb-3">
            <span class="text-muted-foreground">{t("Active subscriptions")}</span>
            <span class="font-semibold tabular-nums">{format.number(data.activeSubscriptions.length)}</span>
          </div>
          <div class="mt-4">
            {#if data.history.length}
              <SeriesChart
                title={t("Recurring revenue trend")}
                type="line"
                curve="smooth"
                data={data.history.map((row, i) => ({ period: months[i], mrr: row.mrr }))}
                config={{ mrr: { label: t("Monthly recurring revenue"), color: "var(--chart-1)" } }}
                formatValue={format.money}
                formatTick={format.compactMoney}
                class="[--chart-height:12.5rem] sm:[--chart-height:14.25rem]"
              />
            {:else}
              <NoRecords>{t("No data in this period.")}</NoRecords>
            {/if}
          </div>
        </Panel>
      {/if}
    </div>
  {/if}
  {#if calendar || tasks}
    <section class="flex flex-col gap-3 pt-2" aria-label={t("Today")}>
      <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 class="text-[17px] font-semibold tracking-tight">{t("Today")}</h2>
        <p class="text-[13px] text-muted-foreground">{format.today(TODAY)}</p>
      </div>
      <div class={`grid gap-[var(--fd-gap)] ${tasks && calendar ? "lg:grid-cols-2" : ""}`}>
        {#if tasks}
          <Panel title={t("My tasks")}>
            {#snippet action()}<PanelLink to="/tasks">{t("All tasks")}</PanelLink>{/snippet}
            {#if data.tasks.length}
              <ul class="divide-y divide-border">
                {#each data.tasks.slice(0, 5) as task (task.id)}
                  {@const done = task.status === "done"}
                  {@const project = task.projectId ? projectNames.get(task.projectId) : undefined}
                  <li class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    {#if taskWrite}
                      <Checkbox
                        aria-label={`${t(done ? "Reopen task" : "Complete task")}: ${task.title}${project ? ` · ${project}` : ""}`}
                        checked={done}
                        data-agent-confirm={done ? `Reopens task “${task.title}”` : `Completes task “${task.title}”`}
                        onCheckedChange={(next) => store.actions.setTaskCompleted(task.id, next === true)}
                      />
                    {/if}
                    <div class="min-w-0 flex-1">
                      <RecordLink to={`/tasks/${task.id}`}>{task.title}</RecordLink>
                      {#if project}<p class="truncate text-[12px] text-muted-foreground">{project}</p>{/if}
                    </div>
                    {#if task.dueAt}<span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{format.day(task.dueAt)}</span>{/if}
                  </li>
                {/each}
              </ul>
            {:else}
              <NoRecords>{t("No tasks assigned to you.")}</NoRecords>
            {/if}
          </Panel>
        {/if}
        {#if calendar}
          <Panel title={t("Meetings")}>
            {#snippet action()}<PanelLink to="/calendar">{t("Calendar")}</PanelLink>{/snippet}
            {#if data.meetings.length}
              <ul class="divide-y divide-border">
                {#each data.meetings.slice(0, 5) as event (event.id)}
                  <li>
                    <Item class="px-0 py-2.5" size="sm">
                      <ItemMedia variant="icon" class="size-8"><CalendarDays {...icon} /></ItemMedia>
                      <ItemContent class="min-w-0 gap-0.5">
                        <ItemTitle class="min-w-0"><RecordLink to={`/calendar/${event.id}`}>{event.title}</RecordLink></ItemTitle>
                        <ItemDescription class="text-[12px] tabular-nums">{event.allDay ? t("All day") : `${format.time(event.start)} – ${format.time(event.end)}`}</ItemDescription>
                      </ItemContent>
                    </Item>
                  </li>
                {/each}
              </ul>
            {:else}
              <NoRecords>{t("No meetings on your calendar today.")}</NoRecords>
            {/if}
          </Panel>
        {/if}
      </div>
    </section>
  {/if}
  {#if support}
    <Panel title={t("Open tickets")} description={t("Awaiting action, in order of response deadline")}>
      {#snippet action()}<PanelLink to="/support/tickets">{t("All tickets")}</PanelLink>{/snippet}
      {#if data.tickets.length}
        <Table aria-label={t("Open tickets")} class="w-full table-fixed [--table-padding:0.35rem] sm:[--table-padding:0.75rem]">
          <TableHeader>
            <TableRow>
              <TableHead class="text-start">{t("Ticket")}</TableHead>
              <TableHead class="w-24 text-end">{t("Status")}</TableHead>
              <TableHead class="hidden w-24 text-end sm:table-cell">{t("Response due")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {#each data.tickets.slice(0, 5) as ticket (ticket.id)}
              <TableRow>
                <TableCell><RecordLink to={`/support/tickets/${ticket.id}`}><span class="me-2 text-muted-foreground tabular-nums">#{ticket.number}</span>{ticket.subject}</RecordLink></TableCell>
                <TableCell class="text-end"><Badge variant={ticket.status === "open" ? "outline" : "secondary"}>{t(ticket.status === "open" ? "Open" : "Pending")}</Badge></TableCell>
                <TableCell class="hidden text-end text-muted-foreground sm:table-cell">{format.day(ticket.slaDueAt)}</TableCell>
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      {:else}
        <NoRecords>{t("No tickets are waiting for a response.")}</NoRecords>
      {/if}
    </Panel>
  {/if}
</section>
