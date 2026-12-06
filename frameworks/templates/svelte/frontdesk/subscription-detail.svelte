<script lang="ts">
  import { Check } from "@lucide/svelte"

  import { Card, CardContent, CardDescription, CardHeader, CardTitle, type CardTitleProps } from "$lib/components/keyframery/card"

  import { subscriptionMrr } from "./data"
  import { ErrorPage } from "./errors"
  import { count, date, money } from "./format"
  import { useLanguage } from "./i18n"
  import { invoicePath } from "./invoice-paths"
  import InvoiceStatus from "./invoice-status.svelte"
  import { icon, InlineLink, PageHeader, pageStack } from "./kit"
  import { usePeopleLabel, usePeopleT } from "./people-strings"
  import { can, useStore } from "./store.svelte"
  import SubscriptionActions from "./subscription-actions.svelte"
  import SubscriptionPlanDialog from "./subscription-plan-dialog.svelte"
  import SubscriptionStatus from "./subscription-status.svelte"
  import { portfolioMrr, subscriptionIntervals, subscriptionsPath } from "./subscription-values"

  let { id }: { id: string } = $props()
  const store = useStore()
  const language = useLanguage()
  const t = usePeopleT()
  const label = usePeopleLabel()
  let subscription = $derived(store.state.subscriptions.find((row) => row.id === id))
  let company = $derived(store.state.companies.find((row) => row.id === subscription?.companyId))
  let plan = $derived(store.state.plans.find((row) => row.id === subscription?.planId))
  let customer = $derived(company?.name ?? t("Unknown customer"))
  let invoices = $derived(store.state.invoices.filter((row) => row.companyId === subscription?.companyId)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).slice(0, 5))
  let writable = $derived(can(store.state, "billing:write"))
  let facts = $derived(subscription ? [
    [t("Billing cycle"), t(subscriptionIntervals[subscription.interval])],
    [t("Seats"), plan ? t("{seats} of {total}", { seats: count(subscription.seats, language()), total: count(plan.seats, language()) }) : count(subscription.seats, language())],
    [t("Started"), date(subscription.startedAt, language())],
    subscription.endedAt ? [t("Ended"), date(subscription.endedAt, language())] : [
      subscription.status === "trialing" ? t("Trial ends") : t("Next renewal"),
      subscription.status === "active" || subscription.status === "trialing" ? date(subscription.renewsAt, language()) : "—",
    ],
  ] : [])
</script>

{#snippet heading({ props, children, state }: Parameters<NonNullable<CardTitleProps["render"]>>[0])}
  <h2 {...props}>{@render children?.(state)}</h2>
{/snippet}

{#if subscription}
  {@const record = subscription}
  {#snippet badges()}<SubscriptionStatus status={record.status} />{/snippet}
  {#snippet description()}<bdi class="font-mono text-xs">{record.id}</bdi>{/snippet}
  {#snippet actions()}
    {#if record.status !== "canceled"}
      <SubscriptionPlanDialog subscription={record} plans={store.state.plans} {customer} totalMrr={portfolioMrr(store.state.subscriptions)} />
    {/if}
    <SubscriptionActions subscription={record} {customer} />
  {/snippet}

  <div class={pageStack}>
    <PageHeader title={company?.name ?? t("Subscription")} back={{ to: subscriptionsPath, label: t("Subscriptions") }}
      {badges} {description} actions={writable ? actions : undefined} />

    <div class="grid items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div class="grid min-w-0 gap-[var(--fd-section)]">
        <Card>
          <CardHeader>
            <CardTitle render={heading}>{t("Current plan")}</CardTitle>
            <CardDescription>{#if plan}<bdi>{label(plan.description)}</bdi>{:else}{t("Plan pricing is unavailable.")}{/if}</CardDescription>
          </CardHeader>
          {#if plan}
            <CardContent class="flex flex-col gap-4">
              <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span class="text-xl font-semibold tracking-tight">{plan.name}</span>
                <span class="text-muted-foreground">
                  <bdi class="text-xl font-semibold text-foreground tabular-nums">{money(record.interval === "yearly" ? plan.yearlyPrice : plan.price, language())}</bdi>
                  {record.interval === "yearly" ? t("/ year") : t("/ month")}
                </span>
              </div>
              <ul class="grid gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-2">
                {#each plan.features as feature (feature)}
                  <li class="flex items-center gap-2"><Check {...icon} class="shrink-0 text-[var(--chart-1)]" /><bdi>{label(feature)}</bdi></li>
                {/each}
              </ul>
            </CardContent>
          {/if}
        </Card>

        <Card>
          <CardHeader><CardTitle render={heading}>{t("Recent invoices")}</CardTitle></CardHeader>
          <CardContent>
            {#if invoices.length}
              <ul class="divide-y divide-border">
                {#each invoices as invoice (invoice.id)}
                  <li class="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <InlineLink to={invoicePath(invoice)}><bdi>{invoice.number}</bdi></InlineLink>
                    <bdi class="text-muted-foreground">{date(invoice.issuedAt, language())}</bdi>
                    <InvoiceStatus status={invoice.status} class="ms-auto" />
                    <bdi dir="ltr" class="w-24 text-end font-medium tabular-nums">{money(invoice.total, language())}</bdi>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="text-muted-foreground">{t("No invoices for this customer yet.")}</p>
            {/if}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle render={heading}>{t("Billing details")}</CardTitle>
          <CardDescription>
            {#if company}<InlineLink to={"/crm/companies/" + encodeURIComponent(company.id)}>{company.name}</InlineLink>{:else}{customer}{/if}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl class="grid gap-3">
            {#each facts as [fact, value] (fact)}
              <div class="flex items-baseline justify-between gap-2">
                <dt class="text-muted-foreground">{fact}</dt>
                <dd class="text-end font-medium tabular-nums"><bdi>{value}</bdi></dd>
              </div>
            {/each}
            <div class="flex justify-between gap-2 border-t border-border pt-3">
              <dt>{t("Monthly recurring revenue")}</dt>
              <dd class="font-semibold tabular-nums"><bdi>{money(subscriptionMrr(record), language())}</bdi></dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
