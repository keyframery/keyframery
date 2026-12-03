<script lang="ts">
  import type { Order } from "./data"
  import { ErrorPage } from "./errors"
  import { storeSlug } from "./export"
  import { PdfDocument } from "./pdf"
  import { customerOf, orderByNumber, useStore } from "./store.svelte"
  import { downloadPdf, invoiceNumber, invoicePage } from "./documents"
  import DocumentFrame from "./document-frame.svelte"
  import InvoiceSheet from "./invoice-sheet.svelte"
  import DocumentSwitch from "./document-switch.svelte"

  let { number }: { number: number } = $props()
  const store = useStore()
  const state = $derived(store.state)
  const order = $derived(Number.isFinite(number) ? orderByNumber(state, number) : undefined)
  const customer = $derived(order ? customerOf(state, order.customerId) : undefined)

  async function saveInvoice(order: Order) {
    const doc = new PdfDocument(`Invoice ${invoiceNumber(order)}`)
    invoicePage(doc, state, order, customer)
    downloadPdf(`${storeSlug(state)}-invoice-${order.number}.pdf`, doc.save())
  }
</script>

{#if !order}
  <ErrorPage code="404" standalone />
{:else}
  <DocumentFrame
    title={`Invoice ${invoiceNumber(order)}`}
    back={{ to: `/orders/${order.number}`, label: `Back to order ${order.number}` }}
    onDownload={() => saveInvoice(order)}
  >
    {#snippet switcher()}
      <DocumentSwitch order={order} current="invoice" />
    {/snippet}
    <InvoiceSheet state={state} order={order} customer={customer} />
  </DocumentFrame>
{/if}
