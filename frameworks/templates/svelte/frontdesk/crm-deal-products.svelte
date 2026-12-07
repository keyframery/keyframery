<script lang="ts">
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Empty, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Deal } from "./data"
  import { dealLineName } from "./crm-strings"
  import { count, money } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { useStore } from "./store.svelte"

  let { deal }: { deal: Deal } = $props()
  const language = useLanguage()
  const store = useStore()
  const t = useT()
  let productsTotal = $derived(deal.lineItems.reduce((total, item) => total + item.price * item.quantity, 0))
</script>

<Card>
  <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Products")}</h2>{/snippet}</CardTitle></CardHeader>
  <CardContent>
    {#if deal.lineItems.length}
      <Table aria-label={t("Deal products")} class="w-full">
        <TableHeader>
          <TableRow>
            <TableHead class="ps-0">{t("Product")}</TableHead>
            <TableHead class="text-end">{t("Qty")}</TableHead>
            <TableHead class="hidden text-end sm:table-cell">{t("Unit price")}</TableHead>
            <TableHead class="pe-0 text-end">{t("Amount")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#each deal.lineItems as item (item.id)}
            <TableRow>
              <TableCell class="ps-0 whitespace-normal">
                <div class="font-medium wrap-anywhere">{dealLineName(item, store.state.plans.find((plan) => plan.id === item.planId)?.name, t)}</div>
                {#if item.planId}<div class="text-xs text-muted-foreground">{store.state.plans.find((plan) => plan.id === item.planId)?.name}</div>{/if}
              </TableCell>
              <TableCell class="text-end tabular-nums">{count(item.quantity, language())}</TableCell>
              <TableCell class="hidden text-end tabular-nums text-muted-foreground sm:table-cell">{money(item.price, language())}</TableCell>
              <TableCell class="pe-0 text-end tabular-nums">{money(item.price * item.quantity, language())}</TableCell>
            </TableRow>
          {/each}
        </TableBody>
        <TableFooter>
          <TableRow class="bg-transparent">
            <TableCell class="ps-0 font-medium">{t("Products total")}</TableCell>
            <TableCell />
            <TableCell class="hidden sm:table-cell" />
            <TableCell class="pe-0 text-end font-semibold tabular-nums">{money(productsTotal, language())}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    {:else}
      <Empty class="min-h-28"><EmptyHeader><EmptyTitle>{t("No products on this deal")}</EmptyTitle></EmptyHeader></Empty>
    {/if}
  </CardContent>
</Card>
