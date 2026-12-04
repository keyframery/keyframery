<script lang="ts">
  import { cn } from "$lib/utils"
  import type { Customer, Order } from "./data"
  import { date, money } from "./format"
  import { type State } from "./store.svelte"
  import { addressLines, IBAN, invoiceNumber, paymentNote } from "./documents"
  import Paper from "./document-paper.svelte"
  import StoreBlock from "./document-store-block.svelte"
  import Field from "./document-field.svelte"

  let { state, order, customer }: { state: State; order: Order; customer: Customer | undefined } = $props()
  const muted = "text-muted-foreground print:text-neutral-500"
  const rule = "border-border print:border-neutral-200"

  const note = $derived(paymentNote(order))
  const s = $derived(state.settings)
  const balance = $derived(order.payment === "pending" && order.status !== "cancelled" ? order.total : 0)
</script>

<Paper label={`Invoice ${invoiceNumber(order)}`}>
  <div class="flex flex-wrap items-start justify-between gap-6">
    <StoreBlock state={state} />
    <div class="flex flex-col items-start gap-1 sm:items-end sm:text-end">
      <span class="text-[24px] leading-none font-semibold tracking-tight">Invoice</span>
      <span class="mt-1 font-medium tabular-nums">{invoiceNumber(order)}</span>
      <span class={cn("tabular-nums", muted)}>Issued {date(order.createdAt)}</span>
      <span class={cn("tabular-nums", muted)}>Order #{order.number}</span>
    </div>
  </div>

  <div class={cn("mt-8 grid gap-6 border-t pt-6 sm:grid-cols-3", rule)}>
    <Field label="Bill to">
      <span class="font-medium">{customer?.name ?? "Customer"}</span>
      {#if customer?.company}
        <span>{customer.company}</span>
      {/if}
      {#if customer}
        {#each addressLines(customer.address) as line}
          <span>{line}</span>
        {/each}
      {/if}
      {#if customer}
        <span class={muted}>{customer.email}</span>
      {/if}
    </Field>
    <Field label="Ship to">
      <span class="font-medium">{customer?.name ?? "Customer"}</span>
      {#each addressLines(order.address) as line}
        <span>{line}</span>
      {/each}
      <span class={muted}>{order.shippingMethod}</span>
    </Field>
    <Field label={note.label === "Payment due" ? "Payment" : "Status"}>
      <span class="font-medium">{note.label}</span>
      <span class={muted}>{note.detail}</span>
    </Field>
  </div>

  <table class="mt-8 w-full border-collapse tabular-nums" aria-label="Items">
    <thead>
      <tr class={cn("border-b text-[10.5px] tracking-wide uppercase", rule, muted)}>
        <th class="pb-2 text-start font-medium">Item</th>
        <th class="w-12 pb-2 text-end font-medium">Qty</th>
        <th class="w-20 pb-2 text-end font-medium">Price</th>
        <th class="w-24 pb-2 text-end font-medium">Amount</th>
      </tr>
    </thead>
    <tbody>
      {#each order.lines as line (line.variantId)}
        <tr class={cn("border-b align-top", rule)}>
          <td class="py-2.5 pe-3">
            <span class="block font-medium">{line.name}</span>
            <span class={cn("block", muted)}>{line.variantTitle}</span>
          </td>
          <td class="py-2.5 text-end">{line.quantity}</td>
          <td class="py-2.5 text-end">{money(line.price)}</td>
          <td class="py-2.5 text-end">{money(line.price * line.quantity)}</td>
        </tr>
      {/each}
    </tbody>
  </table>

  <dl class="mt-4 ms-auto grid w-full max-w-[280px] grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 tabular-nums">
    <dt class={muted}>Subtotal</dt>
    <dd class="text-end">{money(order.subtotal)}</dd>
    {#if order.discount > 0}
      <dt class={muted}>Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
      <dd class="text-end">−{money(order.discount)}</dd>
    {/if}
    <dt class={muted}>Shipping</dt>
    <dd class="text-end">{money(order.shipping)}</dd>
    <div aria-hidden="true" class={cn("col-span-2 my-0.5 border-t", rule)}></div>
    <dt class="font-semibold">Total</dt>
    <dd class="text-end font-semibold">{money(order.total)}</dd>
    <dt class={muted}>Includes VAT at 23%</dt>
    <dd class={cn("text-end", muted)}>{money(order.tax)}</dd>
    {#if order.refunded > 0}
      <dt class={muted}>Refunded</dt>
      <dd class="text-end">−{money(order.refunded)}</dd>
    {/if}
    <dt class="font-medium">{balance ? "Balance due" : "Amount paid"}</dt>
    <dd class="text-end font-medium">{money(balance || (order.status === "cancelled" ? 0 : order.total - order.refunded))}</dd>
  </dl>

  <div class={cn("mt-auto flex flex-col gap-1 border-t pt-5", rule, muted)}>
    {#if balance > 0}
      <span>
        Please pay by bank transfer to {s.legalName}, IBAN {IBAN}, quoting {invoiceNumber(order)}.
      </span>
    {:else}
      <span>Thank you for your order.</span>
    {/if}
    <span>
      {s.legalName} · VAT {s.vatNumber} · Registered in Ireland
    </span>
  </div>
</Paper>
