<script lang="ts">
  import { ChartNoAxesCombined, CircleDollarSign, RefreshCcw, Wallet } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { TODAY } from "./data"
  import { revenueData, type RevenuePeriod } from "./dashboard-revenue"
  import { change, dashboardFormat, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RecordLink, SeriesChart } from "./dashboard-widgets"
  import { translate, useT } from "./i18n"
  import { can, useStore } from "./store.svelte"

  let { months }: { months: RevenuePeriod } = $props()
  const t = useT()
  const store = useStore()
  let state = $derived(store.state)
  let format = $derived(dashboardFormat(state.appearance.language))
  let data = $derived(revenueData(state, months))
  let plans = $derived(data.plans.map((plan) => ({ ...plan, label: translate(state.appearance.language, plan.label) })))
  let timeline = $derived(data.rows.map((row) => ({ ...row, period: format.month(row.month) })))
  let stats = $derived([
    { label: t("Monthly recurring revenue"), value: data.mrr, format: format.money, delta: change(data.mrr, data.priorMrr), comparison: t("vs prior month"), icon: CircleDollarSign, series: { data: data.rows.map((row) => row.mrr), labels: timeline.map((row) => row.period) } },
    { label: t("Annual recurring revenue"), value: data.arr, format: format.money, comparison: t("At the current run rate"), icon: ChartNoAxesCombined },
    { label: t("Average monthly churn"), value: data.averageChurn, format: format.percent, comparison: t("Paid subscriptions lost"), icon: RefreshCcw, downIsGood: true },
    { label: t("Estimated lifetime value"), value: data.lifetimeValue ?? 0, format: data.lifetimeValue === null ? () => "—" : format.money, comparison: t("Monthly revenue per account ÷ churn"), icon: Wallet },
  ])
  let companyNames = $derived(new Map(can(state, "crm:read") ? state.companies.map(({ id, name }) => [id, name]) : []))
</script>

<section aria-label={t("Revenue")} class={dashboardStack}>
  <Metrics label={t("Revenue metrics")} items={stats} />
  <div class={dashboardGrid}>
    <Panel title={t("Recurring revenue")} description={t("Historical month-end and current MRR")} class="lg:col-span-2">
      <SeriesChart
        title={t("Recurring revenue")}
        type="area"
        data={timeline}
        config={{ mrr: { label: t("Monthly recurring revenue"), color: "var(--chart-1)" } }}
        formatValue={format.money}
        formatTick={format.compactMoney}
      />
    </Panel>
    <Panel title={t("Plan mix")} description={t("Recurring revenue by active plan")}>
      {#snippet action()}<PanelLink to="/billing/subscriptions">{t("Subscriptions")}</PanelLink>{/snippet}
      <MixChart title={t("Plan mix")} items={plans} format={format.money} />
      {#if plans.some((plan) => plan.accounts > 0)}
        <ul class="mt-3 divide-y divide-border" aria-label={t("Active accounts by plan")}>
          {#each plans as plan (plan.label)}
            <li class="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <span class="flex-1 truncate font-medium">{plan.label}</span>
              <span class="text-muted-foreground tabular-nums">{format.number(plan.accounts)} {t(plan.accounts === 1 ? "account" : "accounts")}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </Panel>
  </div>
  <div class="grid gap-[var(--fd-gap)] xl:grid-cols-2">
    <Panel title={t("MRR movement")} description={t("New, expanded and lost recurring revenue")}>
      {#snippet action()}
        <div class="text-end">
          <p class="text-[15px] font-semibold tabular-nums">{format.money(data.expansion)}</p>
          <p class="text-[12px] text-muted-foreground">{t("Expansion")}</p>
        </div>
      {/snippet}
      <SeriesChart
        title={t("MRR movement")}
        type="bar"
        stacked
        data={timeline.map((row) => ({ ...row, contraction: -row.contraction, churn: -row.churn }))}
        config={{
          newMrr: { label: t("New MRR"), color: "var(--chart-1)" },
          expansion: { label: t("Expansion"), color: "var(--chart-2)" },
          contraction: { label: t("Contraction"), color: "var(--chart-4)" },
          churn: { label: t("Churn"), color: "var(--destructive)" },
        }}
        formatValue={format.money}
        formatTick={format.compactMoney}
      />
    </Panel>
    <Panel title={t("Cash flow")} description={t("Monthly inflows and outflows")}>
      {#snippet action()}
        <div class="text-end">
          <p class="text-[15px] font-semibold tabular-nums">{format.money(data.cashIn - data.cashOut)}</p>
          <p class="text-[12px] text-muted-foreground">{t("Net cash flow")}</p>
        </div>
      {/snippet}
      <SeriesChart
        title={t("Cash flow")}
        type="bar"
        data={timeline}
        config={{ cashIn: { label: t("Cash in"), color: "var(--chart-1)" }, cashOut: { label: t("Cash out"), color: "var(--chart-4)" } }}
        formatValue={format.money}
        formatTick={format.compactMoney}
      />
    </Panel>
  </div>
  <Panel title={t("Invoices due")} description={t("Open balances awaiting payment")}>
    {#snippet action()}<PanelLink to="/billing/invoices">{t("All invoices")}</PanelLink>{/snippet}
    {#if data.invoiceDue.length}
      <Table aria-label={t("Invoices due")} class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:0.4rem] sm:[--table-padding:0.75rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{t("Invoice")}</TableHead>
            <TableHead class="hidden w-24 text-end sm:table-cell">{t("Due date")}</TableHead>
            <TableHead class="w-20 text-end sm:w-24">{t("Status")}</TableHead>
            <TableHead class="w-24 text-end sm:w-28">{t("Amount")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#each data.invoiceDue.slice(0, 6) as invoice (invoice.id)}
            {@const overdue = invoice.status === "overdue" || Date.parse(invoice.dueAt) < TODAY}
            {@const companyName = companyNames.get(invoice.companyId)}
            <TableRow>
              <TableCell>
                <RecordLink to={`/billing/invoices/${invoice.id}`}>{invoice.number}</RecordLink>
                {#if companyName}<span class="block truncate text-[12px] text-muted-foreground">{companyName}</span>{/if}
              </TableCell>
              <TableCell class="hidden text-end text-muted-foreground sm:table-cell">{format.day(invoice.dueAt)}</TableCell>
              <TableCell class="text-end"><Badge variant={overdue ? "destructive" : "outline"}>{t(overdue ? "Overdue" : "Due")}</Badge></TableCell>
              <TableCell class="text-end font-medium">{format.exactMoney(invoice.total)}</TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    {:else}
      <NoRecords>{t("There are no outstanding invoices.")}</NoRecords>
    {/if}
  </Panel>
</section>
