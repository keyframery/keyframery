<script lang="ts">
  import { CreditCard, Download, Plus } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { BillingReceipt, PaymentMethod } from "./data"
  import { useFileSize } from "./files-strings"
  import { count, date, localeForLanguage, money } from "./format"
  import { translate, useT } from "./i18n"
  import { csvCell, downloadText, icon } from "./kit"
  import CardDialog from "./settings-card-dialog.svelte"
  import { RemovalDialog } from "./settings-kit"
  import PlanDialog from "./settings-plan-dialog.svelte"
  import { can, storageQuota, storageUsed, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  const size = useFileSize()
  let fd = $derived(store.state)
  let storage = $derived(storageUsed(fd))
  let quota = $derived(storageQuota(fd))
  let language = $derived(fd.appearance.language)
  let readable = $derived(can(fd, "billing:read"))
  let writable = $derived(can(fd, "billing:write"))
  let yearly = $derived(fd.workspacePlanInterval === "yearly")
  let plan = $derived(fd.plans.find(({ id }) => id === fd.workspacePlanId))
  let changing = $state(false)
  let adding = $state(false)
  let removing = $state<PaymentMethod | null>(null)

  function download(invoice: BillingReceipt) {
    if (!readable) return
    const billPlan = fd.plans.find(({ id }) => id === invoice.planId)
    const rows = [
      [t("Invoice"), invoice.id],
      [t("Date"), date(invoice.date, language)],
      [t("Billed to"), fd.settings.legalName],
      [t("Plan"), billPlan ? translate(language, billPlan.name) : invoice.planId],
      [t("Status"), invoice.status === "paid" ? t("Paid") : t("Due")],
      [t("Amount"), (invoice.amount / 100).toFixed(2)],
      [t("Currency"), fd.settings.currency],
    ]
    downloadText(`${invoice.id}.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
  }
</script>

{#if !readable}
  <Card><CardContent>{t("Your role cannot view workspace billing.")}</CardContent></Card>
{:else}
  {#if plan}
    <Card>
      <CardHeader>
        <CardTitle>{t("{name} plan").replace("{name}", translate(language, plan.name))}</CardTitle>
        <CardDescription>{t(yearly ? "{amount} per year" : "{amount} per month").replace("{amount}", money(yearly ? plan.yearlyPrice : plan.price, language))}</CardDescription>
        <CardAction>
          <Button disabled={!writable} onclick={() => (changing = true)}>{t("Change plan")}</Button>
        </CardAction>
      </CardHeader>
      <CardContent class="grid gap-4 sm:grid-cols-2">
        <Meter value={Math.min(fd.team.length, plan.seats)} max={plan.seats} aria-label={t("Team seats")} locale={localeForLanguage(t.language)} getValueLabel={() => `${count(fd.team.length, t.language)} / ${count(plan.seats, t.language)}`} class="flex flex-col gap-2">
          <span class="flex w-full items-baseline justify-between gap-2">
            <span class="font-medium">{t("Team seats")}</span>
            <span class="text-xs text-muted-foreground tabular-nums" dir="ltr">{count(fd.team.length, t.language)} / {count(plan.seats, t.language)}</span>
          </span>
          <MeterTrack><MeterIndicator /></MeterTrack>
        </Meter>
        <Meter value={Math.min(storage, quota)} max={quota} aria-label={t("Storage allowance")} locale={localeForLanguage(t.language)} getValueLabel={() => `${size(storage)} / ${size(quota)}`} class="flex flex-col gap-2">
          <span class="flex w-full items-baseline justify-between gap-2">
            <span class="font-medium">{t("Storage allowance")}</span>
            <span class="text-xs text-muted-foreground tabular-nums"><bdi>{size(storage)}</bdi> / <bdi>{size(quota)}</bdi></span>
          </span>
          <MeterTrack><MeterIndicator /></MeterTrack>
        </Meter>
      </CardContent>
    </Card>
  {/if}
  <Card>
    <CardHeader>
      <CardTitle>{t("Payment methods")}</CardTitle>
      <CardDescription>{t("The default card is used for recurring billing.")}</CardDescription>
      <CardAction>
        <Button disabled={!writable} onclick={() => (adding = true)}><Plus {...icon} />{t("Add card")}</Button>
      </CardAction>
    </CardHeader>
    <CardContent>
      {#if fd.paymentMethods.length === 0}<p class="text-muted-foreground">{t("No cards on file.")}</p>{/if}
      <ul class="divide-y divide-border">
        {#each fd.paymentMethods as method (method.id)}
          <li class="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
            <div class="flex min-w-0 items-center gap-3">
              <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CreditCard {...icon} /></span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 font-medium">
                  <bdi>{method.brand} ···· {method.last4}</bdi>
                  {#if method.primary}<Badge variant="outline">{t("Default")}</Badge>{/if}
                </div>
                <p class="mt-0.5 text-xs text-muted-foreground">{t("Expires {date}").replace("{date}", method.expiry.replace(/[0-9]/g, (digit) => count(Number(digit), t.language)))}</p>
              </div>
            </div>
            {#if writable}
              <div class="flex flex-wrap items-center gap-2">
                {#if !method.primary}
                  <Button size="sm" data-agent-confirm={`Makes the card ending ${method.last4} the default payment method`} onclick={() => store.actions.setPrimaryPaymentMethod(method.id)}>
                    {t("Make default")}
                  </Button>
                {/if}
                <Button size="sm" variant="ghost" disabled={fd.paymentMethods.length === 1} onclick={() => (removing = method)}>{t("Remove")}</Button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </CardContent>
  </Card>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>{t("Billing history")}</CardTitle>
      <CardDescription>{t("Download invoices for your records.")}</CardDescription>
    </CardHeader>
    <CardContent>
      <Table aria-label={t("Billing history")} class="w-full [&_tr>*:first-child]:ps-0 [&_tr>*:last-child]:pe-0">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{t("Invoice")}</TableHead>
            <TableHead class="hidden text-start sm:table-cell">{t("Date")}</TableHead>
            <TableHead class="px-1.5 text-start">{t("Status")}</TableHead>
            <TableHead class="px-1.5 text-end">{t("Amount")}</TableHead>
            <TableHead class="w-10 px-1 text-end"><span class="sr-only">{t("Download")}</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#each fd.billingHistory as invoice (invoice.id)}
            <TableRow>
              <TableCell class="py-2 font-medium">
                <bdi>{invoice.id}</bdi>
                <span class="block text-[11px] font-normal text-muted-foreground sm:hidden">{date(invoice.date, language)}</span>
              </TableCell>
              <TableCell class="hidden text-muted-foreground sm:table-cell">{date(invoice.date, language)}</TableCell>
              <TableCell class="px-1.5">
                <Badge variant={invoice.status === "paid" ? "secondary" : "outline"}>{invoice.status === "paid" ? t("Paid") : t("Due")}</Badge>
              </TableCell>
              <TableCell class="px-1.5 text-end tabular-nums"><bdi>{money(invoice.amount, language)}</bdi></TableCell>
              <TableCell class="px-1 text-end">
                <Button size="icon-sm" variant="ghost" aria-label={t("Download {invoice}").replace("{invoice}", invoice.id)} onclick={() => download(invoice)}><Download {...icon} /></Button>
              </TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    </CardContent>
  </Card>
  {#if changing && writable}<PlanDialog onClose={() => (changing = false)} />{/if}
  {#if adding && writable}<CardDialog onClose={() => (adding = false)} />{/if}
  <RemovalDialog
    removal={removing && writable ? {
      title: t("Remove this card?"),
      description: t("The card ending in {last4} will be removed from billing.").replace("{last4}", removing.last4),
      label: t("Remove"),
      confirm: `Removes the card ending ${removing.last4} from billing`,
      run: () => { if (removing) store.actions.removePaymentMethod(removing.id) },
    } : null}
    onClose={() => (removing = null)}
  />
{/if}
