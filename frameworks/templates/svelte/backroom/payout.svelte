<script lang="ts">
  import { Download, Landmark } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import type { Payout } from "./data"
  import { ErrorPage } from "./errors"
  import { date, day, money, plural, time } from "./format"
  import { icon, InlineLink, pageStack, PageHeader } from "./kit"
  import { customerOf, payoutsOf, useStore } from "./store.svelte"
  import PayoutBadge from "./payout-badge.svelte"
  import { exportPayouts, longDay } from "./payout-format"

  let { id }: { id: string } = $props()
  const store = useStore()
  let state = $derived(store.state)
  let payout = $derived(payoutsOf(state).find((p) => p.id === id))
  let charges = $derived(payout?.lines.filter((l) => l.kind === "charge") ?? [])
  let refunds = $derived(payout?.lines.filter((l) => l.kind === "refund") ?? [])
  let lines = $derived(payout ? [...payout.lines].reverse() : [])
  let sentence = $derived(payout ? payoutSentence(payout) : "")

  function payoutSentence(payout: Payout) {
    return payout.status === "scheduled"
        ? `Goes out ${longDay(payout.initiatedAt)}, in the bank ${longDay(payout.arrivesAt)}. Still collecting payments.`
        : payout.status === "in_transit"
          ? `Sent ${longDay(payout.initiatedAt)} to ${payout.bank}, arriving ${longDay(payout.arrivesAt)}`
          : `Sent ${longDay(payout.initiatedAt)}, arrived ${longDay(payout.arrivesAt)} in ${payout.bank}`
  }

  function exportPayout() {
    if (payout) exportPayouts(state, [payout], payout.id.replace("po-", ""))
  }
</script>

{#if payout}
  <div class={pageStack}>
    <PageHeader back={{ to: "/payouts", label: "Back to payouts" }} description={sentence}>
      {#snippet title()}
        <span class="tabular-nums">{money(payout.amount)}</span>
      {/snippet}
      {#snippet badges()}
        <PayoutBadge status={payout.status} />
      {/snippet}
      {#snippet actions()}
        <Button onclick={exportPayout}>
          <Download {...icon} />
          Export
        </Button>
      {/snippet}
    </PageHeader>
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card class="min-w-0 gap-3 self-start">
        <CardHeader>
          <CardTitle>Payments and refunds</CardTitle>
          <CardDescription>
            {payout.from ? `Taken from ${date(payout.from)}` : "Taken since the shop opened"} {payout.to ? ` to ${date(Date.parse(payout.to) - 1)}` : " until it goes out"}
          </CardDescription>
        </CardHeader>
        <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
          {#if lines.length}
            <Table aria-label="Payments and refunds in this payout" class="w-full min-w-[620px]">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-start">Order</TableHead>
                  <TableHead class="text-start">Customer</TableHead>
                  <TableHead class="text-start">Taken</TableHead>
                  <TableHead class="text-end">Amount</TableHead>
                  <TableHead class="text-end">Fee</TableHead>
                  <TableHead class="text-end">Net</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {#each lines as l (l.id)}
                  <TableRow>
                    <TableCell>
                      <span class="flex items-center gap-2">
                        <InlineLink to={`/orders/${l.orderNumber}`} label={`Order ${l.orderNumber}`} class="tabular-nums">
                          #{l.orderNumber}
                        </InlineLink>
                        {#if l.kind === "refund"}
                          <Badge variant="outline">Refund</Badge>
                        {/if}
                      </span>
                    </TableCell>
                    <TableCell class="text-muted-foreground">{customerOf(state, l.customerId)?.name}</TableCell>
                    <TableCell class="text-muted-foreground tabular-nums">{day(l.at)}, {time(l.at)}</TableCell>
                    <TableCell class="text-end tabular-nums">{l.gross < 0 ? `−${money(-l.gross)}` : money(l.gross)}</TableCell>
                    <TableCell class="text-end text-muted-foreground tabular-nums">{l.fee ? `−${money(l.fee)}` : money(0)}</TableCell>
                    <TableCell class="text-end font-medium tabular-nums">{l.net < 0 ? `−${money(-l.net)}` : money(l.net)}</TableCell>
                  </TableRow>
                {/each}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} class="font-medium">{plural(payout.lines.length, "line")}</TableCell>
                  <TableCell class="text-end tabular-nums">{money(payout.charges - payout.refunds)}</TableCell>
                  <TableCell class="text-end text-muted-foreground tabular-nums">−{money(payout.fees)}</TableCell>
                  <TableCell class="text-end font-semibold tabular-nums">{money(payout.amount)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          {:else}
            <p class="px-3 py-6 text-[13px] text-muted-foreground">No card payments yet. They show here as they come in.</p>
          {/if}
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-[13px] tabular-nums">
              <dt class="text-muted-foreground">Payments ({charges.length})</dt>
              <dd class="text-end">{money(payout.charges)}</dd>
              <dt class="text-muted-foreground">Refunds ({refunds.length})</dt>
              <dd class="text-end">{payout.refunds ? `−${money(payout.refunds)}` : money(0)}</dd>
              <dt class="text-muted-foreground">Card fees (1.5% + €0.25)</dt>
              <dd class="text-end">−{money(payout.fees)}</dd>
              <div aria-hidden="true" class="col-span-2 my-0.5 border-t border-border"></div>
              <dt class="font-semibold">{payout.status === "scheduled" ? "Payout so far" : "Payout"}</dt>
              <dd class="text-end font-semibold">{money(payout.amount)}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bank account</CardTitle>
          </CardHeader>
          <CardContent class="flex items-center gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-muted text-muted-foreground">
              <Landmark {...icon} />
            </span>
            <span class="flex min-w-0 flex-col gap-0.5">
              <span class="text-[13px] font-medium">{payout.bank}</span>
              <span class="truncate text-[12px] text-muted-foreground">{state.settings.legalName}, EUR</span>
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
