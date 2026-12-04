<script lang="ts">
  import type { Order } from "./data"
  import { ErrorPage } from "./errors"
  import { storeSlug } from "./export"
  import { plural } from "./format"
  import { PdfDocument } from "./pdf"
  import { customerOf, orderByNumber, useStore } from "./store.svelte"
  import { downloadPdf, packingSlipPage } from "./documents"
  import DocumentFrame from "./document-frame.svelte"
  import PackingSlipSheet from "./packing-slip-sheet.svelte"
  import DocumentSwitch from "./document-switch.svelte"

  let { numbers }: { numbers: number[] } = $props()
  const store = useStore()
  const state = $derived(store.state)
  const orders = $derived(numbers.map((n) => orderByNumber(state, n)).filter((o): o is Order => !!o))
  const single = $derived(numbers.length === 1 ? orders[0] : null)

  async function savePackingSlips() {
    const snapshot = state
    const toPrint = orders
    const parcel = single
    const doc = new PdfDocument(parcel ? `Packing slip #${parcel.number}` : `Packing slips, ${toPrint.length} orders`)
    for (const order of toPrint) {
      await packingSlipPage(doc, snapshot, order, customerOf(snapshot, order.customerId))
    }
    downloadPdf(`${storeSlug(snapshot)}-packing-slip${parcel ? `-${parcel.number}` : `s-${toPrint.length}-orders`}.pdf`, doc.save())
  }
</script>

{#if !orders.length}
  <ErrorPage code="404" standalone />
{:else}
  <DocumentFrame
    title={single ? `Packing slip · #${single.number}` : `Packing slips · ${plural(orders.length, "order")}`}
    back={single ? { to: `/orders/${single.number}`, label: `Back to order ${single.number}` } : { to: "/orders", label: "Back to orders" }}
    onDownload={savePackingSlips}
  >
    {#snippet switcher()}
      {#if single}
        <DocumentSwitch order={single} current="packing-slip" />
      {/if}
    {/snippet}
    {#each orders as o, i (`${o.number}:${i}`)}
      <PackingSlipSheet order={o} customer={customerOf(state, o.customerId)} state={state} />
    {/each}
  </DocumentFrame>
{/if}
