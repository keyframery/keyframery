"use client"

import { ArrowRight, Check, Ellipsis, Repeat2 } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable, DataTableContent, DataTableFooter, DataTableToolbar } from "./table"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"

import { monthlyPlanRevenue, subscriptionMrr, type Plan, type Subscription } from "./data"
import { ErrorPage } from "./errors"
import { count, date, money } from "./format"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack } from "./kit"
import { countKey, invoiceStatuses, usePeopleLabel, usePeopleT, type PeopleT } from "./people-strings"
import { useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"
import { useLanguage } from "./i18n"

const listPath = "/billing/subscriptions"
const statuses = { active: "Active", trialing: "Trialing", paused: "Paused", canceled: "Canceled" } as const
const intervals = { monthly: "Monthly", yearly: "Yearly" } as const
const filterKeys = ["status", "plan", "interval"] as const
const pageSizes = [10, 20, 50]

const portfolioMrr = (subscriptions: Subscription[]) =>
  subscriptions.reduce((sum, subscription) => sum + subscriptionMrr(subscription), 0)

const filterOptions = (values: Record<string, (typeof statuses)[keyof typeof statuses] | (typeof intervals)[keyof typeof intervals]>, t: PeopleT) =>
  Object.entries(values).map(([value, label]) => ({ value, label: t(label) }))

function StatusBadge({ status }: { status: Subscription["status"] }) {
  const t = usePeopleT()
  return (
    <Badge variant={status === "active" ? "success" : status === "canceled" ? "secondary" : "outline"}>
      {t(statuses[status])}
    </Badge>
  )
}

type Row = Subscription & { customer: string; domain: string; plan: string }

function SubscriptionsPage() {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = usePeopleT()
  const router = useRouter()
  const { query } = router
  const rows = state.subscriptions.map((subscription) => {
    const company = state.companies.find((row) => row.id === subscription.companyId)
    return {
      ...subscription,
      customer: company?.name ?? t("Unknown customer"),
      domain: company?.domain ?? "",
      plan: state.plans.find((row) => row.id === subscription.planId)?.name ?? subscription.planId,
    }
  })
  const columns: DataTableColumnDef<Row>[] = [
    {
      id: "customer", header: t("Customer"), accessor: (row) => `${row.customer} ${row.domain}`, sortValue: (row) => row.customer,
      searchable: true, hideable: false,
      cell: (row) => (
        <span className="flex min-w-0 flex-col items-start">
          <InlineLink to={`${listPath}/${row.id}`} className="whitespace-normal text-start">{row.customer}</InlineLink>
          <span className="text-xs text-muted-foreground @max-[30rem]/data-table:hidden"><bdi>{row.domain}</bdi></span>
          <span className="text-xs text-muted-foreground @min-[30rem]/data-table:hidden">{row.plan} · {t(intervals[row.interval])}</span>
        </span>
      ),
    },
    { id: "plan", header: t("Plan"), accessor: (row) => row.planId, sortValue: (row) => row.plan, hideBelow: "sm", filter: { title: t("Plan"), options: state.plans.map(({ id, name }) => ({ value: id, label: name })) }, cell: (row) => row.plan },
    { id: "status", header: t("Status"), accessor: (row) => row.status, filter: { title: t("Status"), options: filterOptions(statuses, t) }, cell: (row) => <StatusBadge status={row.status} /> },
    { id: "interval", header: t("Cycle"), accessor: (row) => row.interval, hideBelow: "lg", filter: { title: t("Cycle"), options: filterOptions(intervals, t) }, cell: (row) => t(intervals[row.interval]) },
    { id: "seats", header: t("Seats"), accessor: (row) => row.seats, align: "end", hideBelow: "lg", cell: (row) => <bdi>{count(row.seats, readerLanguage)}</bdi> },
    {
      id: "renewal", header: t("Renews"), accessor: (row) => row.status === "active" ? row.renewsAt : "",
      hideBelow: "md", cell: (row) => <bdi className="text-muted-foreground">{row.status === "active" ? date(row.renewsAt, readerLanguage) : "—"}</bdi>,
    },
    {
      id: "mrr", header: t("MRR"), accessor: subscriptionMrr, align: "end",
      cell: (row) => <bdi className="font-medium tabular-nums">{money(subscriptionMrr(row), readerLanguage)}</bdi>,
    },
  ]
  const active = rows.filter((row) => row.status === "active").length
  const trialing = rows.filter((row) => row.status === "trialing").length
  const requestedSort = query.get("sort")
  const sortId = requestedSort?.replace(/^-/, "")
  const size = Number(query.get("size"))
  const customers = new Set(rows.filter((row) => row.status === "active").map((row) => row.companyId)).size
  const metrics = [
    [t("Monthly recurring revenue"), money(portfolioMrr(rows), readerLanguage), t("From active subscriptions")],
    [t("Active subscriptions"), count(active, readerLanguage), t(countKey(customers, "Across 1 customer", "Across {count} customers"), { count: count(customers, readerLanguage) })],
    [t("Trials"), count(trialing, readerLanguage), t("Currently evaluating Larkspur")],
  ]

  return (
    <div className={pageStack}>
      <PageHeader title={t("Subscriptions")} description={t("Customer plans, renewals, and recurring revenue.")} />
      <Card className="gap-0 py-0!">
        <CardContent className="px-0">
          <dl className="grid grid-cols-2 sm:grid-cols-3">
            {metrics.map(([label, value, detail], index) => (
              <div key={label} className={index === 0 ? "col-span-2 border-b border-border px-5 py-4 sm:col-span-1 sm:border-b-0" : "border-border px-5 py-4 last:border-s sm:border-s"}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className={`mt-1 font-semibold tracking-tight tabular-nums ${index === 0 ? "text-2xl" : "text-xl"}`}><bdi>{value}</bdi></dd>
                <dd className="mt-0.5 text-xs text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <DataTable
        label={t("Subscriptions")}
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        selectable={false}
        search={query.get("q") ?? ""}
        onSearchChange={(q) => router.setQuery({ q, page: null })}
        filters={Object.fromEntries(filterKeys.map((key) => [key, query.get(key)?.split(",").filter(Boolean) ?? []]))}
        onFiltersChange={(filters) => router.setQuery({ ...Object.fromEntries(filterKeys.map((key) => [key, filters[key]?.join(",") || null])), page: null })}
        sort={sortId && columns.some((column) => column.id === sortId) ? { id: sortId, direction: requestedSort?.startsWith("-") ? "descending" : "ascending" } : null}
        onSortChange={(sort) => router.setQuery({ sort: sort ? `${sort.direction === "descending" ? "-" : ""}${sort.id}` : null, page: null })}
        hiddenColumns={query.get("hide")?.split(",").filter(Boolean) ?? []}
        onHiddenColumnsChange={(hidden) => router.setQuery({ hide: hidden.join(",") })}
        page={Math.max(1, Math.floor(Number(query.get("page")) || 1))}
        onPageChange={(page) => router.setQuery({ page: page > 1 ? String(page) : null })}
        pageSize={pageSizes.includes(size) ? size : pageSizes[0]}
        pageSizes={pageSizes}
        onPageSizeChange={(size) => router.setQuery({ size: String(size), page: null })}
      >
        <DataTableToolbar searchPlaceholder={t("Search customers")} />
        <DataTableContent emptyTitle={t("No subscriptions match")} emptyDescription={t("Try another customer name or clear the filters.")} />
        <DataTableFooter label={t("subscriptions")} />
      </DataTable>
    </div>
  )
}

function SubscriptionPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = usePeopleT()
  const label = usePeopleLabel()
  const subscription = state.subscriptions.find((row) => row.id === id)
  if (!subscription) return <ErrorPage code="404" />

  const company = state.companies.find((row) => row.id === subscription.companyId)
  const plan = state.plans.find((row) => row.id === subscription.planId)
  const customer = company?.name ?? t("Unknown customer")
  const subscriptionFacts = [
    [t("Billing cycle"), t(intervals[subscription.interval])],
    [t("Seats"), plan ? t("{seats} of {total}", { seats: count(subscription.seats, readerLanguage), total: count(plan.seats, readerLanguage) }) : count(subscription.seats, readerLanguage)],
    [t("Started"), date(subscription.startedAt, readerLanguage)],
    subscription.endedAt ? [t("Ended"), date(subscription.endedAt, readerLanguage)] : [
      subscription.status === "trialing" ? t("Trial ends") : t("Next renewal"),
      subscription.status === "active" || subscription.status === "trialing" ? date(subscription.renewsAt, readerLanguage) : "—",
    ],
  ]

  return (
    <div className={pageStack}>
      <PageHeader
        title={company?.name ?? t("Subscription")}
        back={{ to: listPath, label: t("Subscriptions") }}
        badges={<StatusBadge status={subscription.status} />}
        description={<bdi className="font-mono text-xs">{subscription.id}</bdi>}
        actions={can(state, "billing:write") && subscription.status !== "canceled" && <>
          <ChangePlanDialog subscription={subscription} plans={state.plans} customer={customer} totalMrr={portfolioMrr(state.subscriptions)} />
          <SubscriptionActions subscription={subscription} customer={customer} />
        </>}
      />

      <div className="grid items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-[var(--fd-section)]">
          <Card>
            <CardHeader>
              <CardTitle render={<h2 />}>{t("Current plan")}</CardTitle>
              <CardDescription>{plan ? <bdi>{label(plan.description)}</bdi> : t("Plan pricing is unavailable.")}</CardDescription>
            </CardHeader>
            {plan && (
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="text-xl font-semibold tracking-tight">{plan.name}</span>
                  <span className="text-muted-foreground">
                    <bdi className="text-xl font-semibold text-foreground tabular-nums">{money(subscription.interval === "yearly" ? plan.yearlyPrice : plan.price, readerLanguage)}</bdi>
                    {" "}{subscription.interval === "yearly" ? t("/ year") : t("/ month")}
                  </span>
                </div>
                <ul className="grid gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-2">
                  {plan.features.map((feature) => <li key={feature} className="flex items-center gap-2"><Check {...icon} className="shrink-0 text-[var(--chart-1)]" /><bdi>{label(feature)}</bdi></li>)}
                </ul>
              </CardContent>
            )}
          </Card>
          <RecentInvoices companyId={subscription.companyId} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle render={<h2 />}>{t("Billing details")}</CardTitle>
            <CardDescription>{company ? <InlineLink to={`/crm/companies/${company.id}`}>{company.name}</InlineLink> : customer}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3">
              {subscriptionFacts.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-end font-medium tabular-nums"><bdi>{value}</bdi></dd>
                </div>
              ))}
              <div className="flex justify-between gap-2 border-t border-border pt-3">
                <dt>{t("Monthly recurring revenue")}</dt>
                <dd className="font-semibold tabular-nums"><bdi>{money(subscriptionMrr(subscription), readerLanguage)}</bdi></dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function RecentInvoices({ companyId }: { companyId: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = usePeopleT()
  const invoices = state.invoices.filter((row) => row.companyId === companyId).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).slice(0, 5)
  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2 />}>{t("Recent invoices")}</CardTitle>
      </CardHeader>
      <CardContent>
        {invoices.length ? (
          <ul className="divide-y divide-border">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <InlineLink to={`/billing/invoices/${invoice.id}`}><bdi>{invoice.number}</bdi></InlineLink>
                <bdi className="text-muted-foreground">{date(invoice.issuedAt, readerLanguage)}</bdi>
                <Badge className="ms-auto" variant={invoice.status === "paid" ? "success" : invoice.status === "overdue" ? "destructive" : invoice.status === "draft" ? "outline" : "secondary"}>
                  {t(invoiceStatuses[invoice.status])}
                </Badge>
                <bdi dir="ltr" className="w-24 text-end font-medium tabular-nums">{money(invoice.total, readerLanguage)}</bdi>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">{t("No invoices for this customer yet.")}</p>}
      </CardContent>
    </Card>
  )
}

function ChangePlanDialog({ subscription, plans, customer, totalMrr }: { subscription: Subscription; plans: Plan[]; customer: string; totalMrr: number }) {
  const readerLanguage = useLanguage()
  const { actions } = useStore()
  const t = usePeopleT()
  const [open, setOpen] = React.useState(false)
  const [planId, setPlanId] = React.useState(subscription.planId)
  const [interval, setInterval] = React.useState(subscription.interval)
  const [error, setError] = React.useState("")
  const plan = plans.find((row) => row.id === planId)
  const current = subscriptionMrr(subscription)
  const projected = subscription.status === "active" && plan ? monthlyPlanRevenue(plan, interval) : 0
  const changed = planId !== subscription.planId || interval !== subscription.interval

  function onOpenChange(next: boolean) {
    if (next) {
      setPlanId(subscription.planId)
      setInterval(subscription.interval)
      setError("")
    }
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="primary" />}><Repeat2 {...icon} />{t("Change plan")}</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={(event) => {
          event.preventDefault()
          if (!plan || !changed) return
          try {
            actions.changeSubscriptionPlan(subscription.id, plan.id, interval)
            setOpen(false)
          } catch (error) {
            setError(error instanceof Error ? error.message : t("The plan could not be changed."))
          }
        }}>
          <DialogHeader>
            <DialogTitle>{t("Change plan")}</DialogTitle>
            <DialogDescription>{t("Update the subscription for {customer}.", { customer })}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <LabelledField label={t("Plan")}>
              <Choice label={t("Plan")} value={planId} onChange={setPlanId} options={plans.map((row) => ({ value: row.id, label: row.name }))} />
            </LabelledField>
            <LabelledField label={t("Billing cycle")}>
              <Choice label={t("Billing cycle")} value={interval} onChange={(next) => setInterval(next === "yearly" ? "yearly" : "monthly")} options={filterOptions(intervals, t)} />
            </LabelledField>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 px-3 py-3 text-[13px]" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span>{t("Workspace MRR")}</span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <bdi dir="ltr" className="text-muted-foreground">{money(totalMrr, readerLanguage)}</bdi>
                <ArrowRight {...icon} className="rtl:-scale-x-100" />
                <bdi dir="ltr" className="font-semibold">{money(totalMrr + projected - current, readerLanguage)}</bdi>
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {projected === current ? t("No change in monthly recurring revenue.") : t(projected > current ? "{amount} increase per month." : "{amount} decrease per month.", { amount: money(Math.abs(projected - current), readerLanguage) })}
            </p>
          </div>
          {plan && plan.seats < subscription.seats && (
            <p className="text-xs text-muted-foreground">{t("Included seats will change from {from} to {to}.", { from: count(subscription.seats, readerLanguage), to: count(plan.seats, readerLanguage) })}</p>
          )}
          {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button variant="primary" type="submit" disabled={!plan || !changed} data-agent-confirm={`Changes ${customer} to ${plan?.name ?? planId}, billed ${interval}`}>
              {t("Save plan")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const transition = {
  pause: { label: "Pause", action: "Pause subscription", title: "Pause subscription?", description: "Recurring billing stops until this subscription is resumed." },
  resume: { label: "Resume", action: "Resume subscription", title: "Resume subscription?", description: "Recurring billing restarts at the current plan rate." },
  cancel: { label: "Cancel", action: "Cancel subscription", title: "Cancel subscription?", description: "The subscription ends immediately and recurring billing stops." },
} as const

function SubscriptionActions({ subscription, customer }: { subscription: Subscription; customer: string }) {
  const readerLanguage = useLanguage()
  const { actions } = useStore()
  const t = usePeopleT()
  const [pending, setPending] = React.useState<keyof typeof transition | null>(null)
  const choice = pending ? transition[pending] : null
  const current = subscriptionMrr(subscription)
  const projected = pending === "resume" ? subscription.mrr : 0

  function submit() {
    try {
      if (pending === "pause") actions.pauseSubscription(subscription.id)
      if (pending === "resume") actions.resumeSubscription(subscription.id)
      if (pending === "cancel") actions.cancelSubscription(subscription.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The subscription could not be changed."))
    }
    setPending(null)
  }

  return (
    <>
      <Menu>
        <MenuTrigger render={<Button size="icon" aria-label={t("Manage subscription")} />}><Ellipsis {...icon} /></MenuTrigger>
        <MenuContent align="end">
          {subscription.status === "active" && <MenuItem onClick={() => setPending("pause")}>{t("Pause subscription")}</MenuItem>}
          {subscription.status === "paused" && <MenuItem onClick={() => setPending("resume")}>{t("Resume subscription")}</MenuItem>}
          <MenuItem destructive onClick={() => setPending("cancel")}>{t("Cancel subscription")}</MenuItem>
        </MenuContent>
      </Menu>
      <AlertDialog open={!!choice} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{choice && t(choice.title)}</AlertDialogTitle>
            <AlertDialogDescription>
              {customer}. {choice && t(choice.description)} {projected === current ? t("Workspace MRR will stay the same.") : t(projected > current ? "Workspace MRR will increase by {amount}." : "Workspace MRR will decrease by {amount}.", { amount: money(Math.abs(projected - current), readerLanguage) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>{t("Go back")}</AlertDialogClose>
            <AlertDialogClose
              variant={pending === "resume" ? "primary" : "destructive"}
              data-agent-confirm={`${choice?.label} the subscription for ${customer}`}
              onClick={submit}
            >
              {choice && t(choice.action)}
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export const subscriptionsRoutes: RouteDef[] = [
  { pattern: listPath, title: "Subscriptions", permission: "billing:read", render: () => <SubscriptionsPage /> },
  {
    pattern: `${listPath}/:id`, title: "Subscription", permission: "billing:read",
    crumbs: () => [{ label: "Subscriptions", to: listPath }, { label: "Subscription" }],
    render: ({ params }) => <SubscriptionPage key={params.id} id={params.id} />,
  },
]
