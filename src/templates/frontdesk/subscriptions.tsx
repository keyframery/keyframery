"use client"

import { ArrowRight, Check, Ellipsis, Repeat2 } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"

import { monthlyPlanRevenue, subscriptionMrr, type Plan, type Subscription } from "./data"
import { ErrorPage } from "./errors"
import { date, money, plural } from "./format"
import { useT } from "./i18n"
import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack } from "./kit"
import { useRouter, type RouteDef } from "./router"
import { can, useStore } from "./store"

const listPath = "/billing/subscriptions"
const statuses = { active: "Active", trialing: "Trialing", paused: "Paused", canceled: "Canceled" } as const
const intervals = { monthly: "Monthly", yearly: "Yearly" } as const
const filterKeys = ["status", "plan", "interval"] as const
const pageSizes = [10, 20, 50]

const portfolioMrr = (subscriptions: Subscription[]) =>
  subscriptions.reduce((sum, subscription) => sum + subscriptionMrr(subscription), 0)

const filterOptions = (values: Record<string, string>) =>
  Object.entries(values).map(([value, label]) => ({ value, label }))

function StatusBadge({ status }: { status: Subscription["status"] }) {
  return (
    <Badge variant={status === "active" ? "success" : status === "canceled" ? "secondary" : "outline"}>
      {statuses[status]}
    </Badge>
  )
}

type Row = Subscription & { customer: string; domain: string; plan: string }

function SubscriptionsPage() {
  const { state } = useStore()
  const t = useT()
  const router = useRouter()
  const { query } = router
  const rows = state.subscriptions.map((subscription) => {
    const company = state.companies.find((row) => row.id === subscription.companyId)
    return {
      ...subscription,
      customer: company?.name ?? "Unknown customer",
      domain: company?.domain ?? "",
      plan: state.plans.find((row) => row.id === subscription.planId)?.name ?? subscription.planId,
    }
  })
  const columns: DataTableColumnDef<Row>[] = [
    {
      id: "customer", header: "Customer", accessor: (row) => `${row.customer} ${row.domain}`, sortValue: (row) => row.customer,
      searchable: true, hideable: false,
      cell: (row) => (
        <span className="flex min-w-0 flex-col items-start">
          <InlineLink to={`${listPath}/${row.id}`} className="whitespace-normal text-start">{row.customer}</InlineLink>
          <span className="text-xs text-muted-foreground @max-[30rem]/data-table:hidden"><bdi>{row.domain}</bdi></span>
          <span className="text-xs text-muted-foreground @min-[30rem]/data-table:hidden">{row.plan} · {intervals[row.interval]}</span>
        </span>
      ),
    },
    { id: "plan", header: "Plan", accessor: (row) => row.planId, sortValue: (row) => row.plan, hideBelow: "sm", filter: { options: state.plans.map(({ id, name }) => ({ value: id, label: name })) }, cell: (row) => row.plan },
    { id: "status", header: "Status", accessor: (row) => row.status, filter: { options: filterOptions(statuses) }, cell: (row) => <StatusBadge status={row.status} /> },
    { id: "interval", header: "Cycle", accessor: (row) => row.interval, hideBelow: "lg", filter: { options: filterOptions(intervals) }, cell: (row) => intervals[row.interval] },
    { id: "seats", header: "Seats", accessor: (row) => row.seats, align: "end", hideBelow: "lg" },
    {
      id: "renewal", header: "Renews", accessor: (row) => row.status === "active" ? row.renewsAt : "",
      hideBelow: "md", cell: (row) => <span className="text-muted-foreground">{row.status === "active" ? date(row.renewsAt) : "—"}</span>,
    },
    {
      id: "mrr", header: "MRR", accessor: subscriptionMrr, align: "end",
      cell: (row) => <bdi className="font-medium tabular-nums">{money(subscriptionMrr(row))}</bdi>,
    },
  ]
  const active = rows.filter((row) => row.status === "active").length
  const trialing = rows.filter((row) => row.status === "trialing").length
  const requestedSort = query.get("sort")
  const sortId = requestedSort?.replace(/^-/, "")
  const size = Number(query.get("size"))
  const metrics = [
    ["Monthly recurring revenue", money(portfolioMrr(rows)), "From active subscriptions"],
    ["Active subscriptions", String(active), `Across ${plural(new Set(rows.filter((row) => row.status === "active").map((row) => row.companyId)).size, "customer")}`],
    ["Trials", String(trialing), "Currently evaluating Larkspur"],
  ]

  return (
    <div className={pageStack}>
      <PageHeader title={t("Subscriptions")} description="Customer plans, renewals, and recurring revenue." />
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
        searchPlaceholder="Search customers"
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
        emptyTitle="No subscriptions match"
        emptyDescription="Try another customer name or clear the filters."
      />
    </div>
  )
}

function SubscriptionPage({ id }: { id: string }) {
  const { state } = useStore()
  const t = useT()
  const subscription = state.subscriptions.find((row) => row.id === id)
  if (!subscription) return <ErrorPage code="404" />

  const company = state.companies.find((row) => row.id === subscription.companyId)
  const plan = state.plans.find((row) => row.id === subscription.planId)
  const customer = company?.name ?? "Unknown customer"
  const subscriptionFacts = [
    ["Billing cycle", intervals[subscription.interval]],
    ["Seats", plan ? `${subscription.seats} of ${plan.seats}` : subscription.seats],
    ["Started", date(subscription.startedAt)],
    subscription.endedAt ? ["Ended", date(subscription.endedAt)] : [
      subscription.status === "trialing" ? "Trial ends" : "Next renewal",
      subscription.status === "active" || subscription.status === "trialing" ? date(subscription.renewsAt) : "—",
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
        <Card>
          <CardHeader>
            <CardTitle render={<h2 />}>Current plan</CardTitle>
            <CardDescription>{plan?.description ?? "Plan pricing is unavailable."}</CardDescription>
          </CardHeader>
          {plan && (
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-xl font-semibold tracking-tight">{plan.name}</span>
                <span className="text-muted-foreground">
                  <bdi className="text-xl font-semibold text-foreground tabular-nums">{money(subscription.interval === "yearly" ? plan.yearlyPrice : plan.price)}</bdi>
                  {" "}/ {subscription.interval === "yearly" ? "year" : "month"}
                </span>
              </div>
              <ul className="grid gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-2">
                {plan.features.map((feature) => <li key={feature} className="flex items-center gap-2"><Check {...icon} className="shrink-0 text-[var(--chart-1)]" />{feature}</li>)}
              </ul>
            </CardContent>
          )}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle render={<h2 />}>Billing details</CardTitle>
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
                <dt>Monthly recurring revenue</dt>
                <dd className="font-semibold tabular-nums"><bdi>{money(subscriptionMrr(subscription))}</bdi></dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ChangePlanDialog({ subscription, plans, customer, totalMrr }: { subscription: Subscription; plans: Plan[]; customer: string; totalMrr: number }) {
  const { actions } = useStore()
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
      <DialogTrigger render={<Button variant="primary" />}><Repeat2 {...icon} />Change plan</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={(event) => {
          event.preventDefault()
          if (!plan || !changed) return
          try {
            actions.changeSubscriptionPlan(subscription.id, plan.id, interval)
            setOpen(false)
          } catch (error) {
            setError(error instanceof Error ? error.message : "The plan could not be changed.")
          }
        }}>
          <DialogHeader>
            <DialogTitle>Change plan</DialogTitle>
            <DialogDescription>Update the subscription for {customer}.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <LabelledField label="Plan">
              <Choice label="Plan" value={planId} onChange={setPlanId} options={plans.map((row) => ({ value: row.id, label: row.name }))} />
            </LabelledField>
            <LabelledField label="Billing cycle">
              <Choice label="Billing cycle" value={interval} onChange={(next) => setInterval(next === "yearly" ? "yearly" : "monthly")} options={filterOptions(intervals)} />
            </LabelledField>
          </div>
          <div className="rounded-xl border border-border bg-muted/40 px-3 py-3 text-[13px]" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span>Workspace MRR</span>
              <span className="inline-flex items-center gap-2 tabular-nums">
                <bdi className="text-muted-foreground">{money(totalMrr)}</bdi>
                <ArrowRight {...icon} className="rtl:-scale-x-100" />
                <bdi className="font-semibold">{money(totalMrr + projected - current)}</bdi>
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {projected === current ? "No change in monthly recurring revenue." : `${money(Math.abs(projected - current))} ${projected > current ? "increase" : "decrease"} per month.`}
            </p>
          </div>
          {plan && plan.seats < subscription.seats && (
            <p className="text-xs text-muted-foreground">Included seats will change from {subscription.seats} to {plan.seats}.</p>
          )}
          {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          <DialogFooter>
            <DialogClose>Cancel</DialogClose>
            <Button variant="primary" type="submit" disabled={!plan || !changed} data-agent-confirm={`Changes ${customer} to ${plan?.name ?? planId}, billed ${interval}`}>
              Save plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const transition = {
  pause: { label: "Pause", description: "Recurring billing stops until this subscription is resumed." },
  resume: { label: "Resume", description: "Recurring billing restarts at the current plan rate." },
  cancel: { label: "Cancel", description: "The subscription ends immediately and recurring billing stops." },
} as const

function SubscriptionActions({ subscription, customer }: { subscription: Subscription; customer: string }) {
  const { actions } = useStore()
  const [pending, setPending] = React.useState<keyof typeof transition | null>(null)
  const choice = pending ? transition[pending] : null
  const current = subscriptionMrr(subscription)
  const projected = pending === "resume" ? subscription.mrr : 0

  function submit() {
    if (pending === "pause") actions.pauseSubscription(subscription.id)
    if (pending === "resume") actions.resumeSubscription(subscription.id)
    if (pending === "cancel") actions.cancelSubscription(subscription.id)
    setPending(null)
  }

  return (
    <>
      <Menu>
        <MenuTrigger render={<Button size="icon" aria-label="Manage subscription" />}><Ellipsis {...icon} /></MenuTrigger>
        <MenuContent align="end">
          {subscription.status === "active" && <MenuItem onClick={() => setPending("pause")}>Pause subscription</MenuItem>}
          {subscription.status === "paused" && <MenuItem onClick={() => setPending("resume")}>Resume subscription</MenuItem>}
          <MenuItem destructive onClick={() => setPending("cancel")}>Cancel subscription</MenuItem>
        </MenuContent>
      </Menu>
      <AlertDialog open={!!choice} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{choice?.label} subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              {customer}. {choice?.description} {projected === current ? "Workspace MRR will stay the same." : `Workspace MRR will ${projected > current ? "increase" : "decrease"} by ${money(Math.abs(projected - current))}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Go back</AlertDialogClose>
            <AlertDialogClose
              variant={pending === "resume" ? "primary" : "destructive"}
              data-agent-confirm={`${choice?.label} the subscription for ${customer}`}
              onClick={submit}
            >
              {choice?.label} subscription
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
