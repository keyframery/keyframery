"use client"

import { ChartNoAxesCombined, CircleDollarSign, RefreshCcw, Wallet } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { TODAY } from "./data"
import { change, currencyUnits, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RecordLink, type ReportRow, SeriesChart, share, sum, useDashboardFormat } from "./dashboard-widgets"
import { translate, useT } from "./i18n"
import { can, type State, useStore } from "./store"

export type RevenuePeriod = 3 | 12 | 24

function revenueData(state: State, months: RevenuePeriod) {
  const active = state.subscriptions.filter(({ status }) => status === "active")
  const mrr = sum(active, (subscription) => subscription.mrr)
  const history = [...state.mrrHistory].sort((a, b) => a.month.localeCompare(b.month))
  const report = history.slice(-months)
  // The final snapshot's live MRR reflects plan changes in the preview.
  const rows = report.map((row, i) => i === report.length - 1 ? { ...row, mrr } : row)
  const previous = history.slice(-months - 1, -1)
  const averageChurn = share(
    sum(rows.slice(rows.length - previous.length), (row) => row.customersLost),
    sum(previous, (row) => row.activeSubscriptions),
  )
  const arpa = share(mrr, active.length)
  const invoiceDue = state.invoices.filter((invoice) => invoice.status === "sent" || invoice.status === "overdue")
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const plans = state.plans.map((plan) => {
    const subscriptions = active.filter((subscription) => subscription.planId === plan.id)
    return { label: plan.name, value: sum(subscriptions, (subscription) => subscription.mrr), accounts: subscriptions.length }
  })

  return {
    rows, mrr, arr: mrr * 12, invoiceDue, plans, averageChurn,
    lifetimeValue: averageChurn ? Math.round(arpa / averageChurn) : null,
    priorMrr: history.at(-2)?.mrr ?? 0,
    expansion: sum(rows, (row) => row.expansion),
    cashIn: sum(rows, (row) => row.cashIn),
    cashOut: sum(rows, (row) => row.cashOut),
  }
}

const FINANCIAL_SERIES = [
  { key: "mrr", label: "Monthly recurring revenue" },
  { key: "newMrr", label: "New MRR" },
  { key: "expansion", label: "Expansion MRR" },
  { key: "contraction", label: "Contraction" },
  { key: "churn", label: "Churned MRR" },
  { key: "cashIn", label: "Cash in" },
  { key: "cashOut", label: "Cash out" },
] as const

export function revenueReport(state: State, months: RevenuePeriod): ReportRow[] {
  if (!can(state, "billing:read")) return []
  const data = revenueData(state, months)
  return [
    ["Revenue metrics", "Current MRR", "", currencyUnits(data.mrr), "USD"],
    ["Revenue metrics", "ARR", "", currencyUnits(data.arr), "USD"],
    ["Revenue metrics", "Expansion", "", currencyUnits(data.expansion), "USD"],
    ["Revenue metrics", "Net cash flow", "", currencyUnits(data.cashIn - data.cashOut), "USD"],
    ["Revenue metrics", "Average monthly churn", "", (data.averageChurn * 100).toFixed(2), "%"],
    ["Revenue metrics", "Estimated lifetime value", "", data.lifetimeValue === null ? "" : currencyUnits(data.lifetimeValue), "USD"],
    ...data.rows.flatMap((row) => FINANCIAL_SERIES.map(({ key, label }): ReportRow => ["Monthly performance", label, row.month.slice(0, 7), currencyUnits(row[key]), "USD"])),
    ...data.plans.map((plan): ReportRow => ["Plan mix", "Monthly recurring revenue", plan.label, currencyUnits(plan.value), "USD"]),
    ...data.invoiceDue.map((invoice): ReportRow => ["Invoices due", "Amount due", invoice.number, currencyUnits(invoice.total), "USD"]),
  ]
}

export function RevenueDashboard({ months }: { months: RevenuePeriod }) {
  const t = useT()
  const { state } = useStore()
  const format = useDashboardFormat()
  const data = revenueData(state, months)
  const plans = data.plans.map((plan) => ({ ...plan, label: translate(state.appearance.language, plan.label) }))
  const timeline = data.rows.map((row) => ({ ...row, period: format.month(row.month) }))
  const stats = [
    { label: t("Monthly recurring revenue"), value: data.mrr, format: format.money, delta: change(data.mrr, data.priorMrr), comparison: t("vs prior month"), icon: CircleDollarSign, series: { data: data.rows.map((row) => row.mrr), labels: timeline.map((row) => row.period) } },
    { label: t("Annual recurring revenue"), value: data.arr, format: format.money, comparison: t("At the current run rate"), icon: ChartNoAxesCombined },
    { label: t("Average monthly churn"), value: data.averageChurn, format: format.percent, comparison: t("Paid subscriptions lost"), icon: RefreshCcw, downIsGood: true },
    { label: t("Estimated lifetime value"), value: data.lifetimeValue ?? 0, format: data.lifetimeValue === null ? () => "—" : format.money, comparison: t("Monthly revenue per account ÷ churn"), icon: Wallet },
  ]
  const companyNames = new Map(state.companies.map(({ id, name }) => [id, name]))

  return (
    <section aria-label={t("Revenue")} className={dashboardStack}>
      <Metrics label={t("Revenue metrics")} items={stats} />
      <div className={dashboardGrid}>
        <Panel title={t("Recurring revenue")} description={t("Historical month-end and current MRR")} className="lg:col-span-2">
          <SeriesChart
            title={t("Recurring revenue")}
            type="area"
            data={timeline}
            config={{ mrr: { label: t("Monthly recurring revenue"), color: "var(--chart-1)" } }}
            formatValue={format.money}
            formatTick={format.compactMoney}
          />
        </Panel>
        <Panel title={t("Plan mix")} description={t("Recurring revenue by active plan")} action={<PanelLink to="/billing/subscriptions">{t("Subscriptions")}</PanelLink>}>
          <MixChart title={t("Plan mix")} items={plans} format={format.money} />
          {plans.some((plan) => plan.accounts > 0) && (
            <ul className="mt-3 divide-y divide-border" aria-label={t("Active accounts by plan")}>
              {plans.map((plan) => (
                <li key={plan.label} className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="flex-1 truncate font-medium">{plan.label}</span>
                  <span className="text-muted-foreground tabular-nums">{format.number(plan.accounts)} {t(plan.accounts === 1 ? "account" : "accounts")}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <div className="grid gap-[var(--fd-gap)] xl:grid-cols-2">
        <Panel title={t("MRR movement")} description={t("New, expanded and lost recurring revenue")} action={
          <div className="text-end">
            <p className="text-[15px] font-semibold tabular-nums">{format.money(data.expansion)}</p>
            <p className="text-[12px] text-muted-foreground">{t("Expansion")}</p>
          </div>
        }>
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
        <Panel title={t("Cash flow")} description={t("Monthly inflows and outflows")} action={
          <div className="text-end">
            <p className="text-[15px] font-semibold tabular-nums">{format.money(data.cashIn - data.cashOut)}</p>
            <p className="text-[12px] text-muted-foreground">{t("Net cash flow")}</p>
          </div>
        }>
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
      <Panel title={t("Invoices due")} description={t("Open balances awaiting payment")} action={<PanelLink to="/billing/invoices">{t("All invoices")}</PanelLink>}>
        {data.invoiceDue.length ? (
          <Table aria-label={t("Invoices due")} className="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:0.4rem] sm:[--table-padding:0.75rem]">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Invoice")}</TableHead>
                <TableHead className="hidden w-24 text-end sm:table-cell">{t("Due date")}</TableHead>
                <TableHead className="w-20 text-end sm:w-24">{t("Status")}</TableHead>
                <TableHead className="w-24 text-end sm:w-28">{t("Amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.invoiceDue.slice(0, 6).map((invoice) => {
                const overdue = invoice.status === "overdue" || Date.parse(invoice.dueAt) < TODAY
                return (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <RecordLink to={`/billing/invoices/${invoice.id}`}>{invoice.number}</RecordLink>
                      <span className="block truncate text-[12px] text-muted-foreground">{companyNames.get(invoice.companyId)}</span>
                    </TableCell>
                    <TableCell className="hidden text-end text-muted-foreground sm:table-cell">{format.day(invoice.dueAt)}</TableCell>
                    <TableCell className="text-end"><Badge variant={overdue ? "destructive" : "outline"}>{t(overdue ? "Overdue" : "Due")}</Badge></TableCell>
                    <TableCell className="text-end font-medium">{format.exactMoney(invoice.total)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : <NoRecords>{t("There are no outstanding invoices.")}</NoRecords>}
      </Panel>
    </section>
  )
}
