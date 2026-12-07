import { currencyUnits, type ReportRow, share, sum } from "./dashboard-widgets"
import { can, type State } from "./store"

export type RevenuePeriod = 3 | 12 | 24

export function revenueData(state: State, months: RevenuePeriod) {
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
