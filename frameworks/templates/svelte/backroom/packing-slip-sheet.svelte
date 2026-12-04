<script lang="ts">
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { cn } from "$lib/utils"
  import type { Customer, Order } from "./data"
  import { date, plural } from "./format"
  import { itemsIn } from "./kit"
  import { type State } from "./store.svelte"
  import { addressLines } from "./documents"
  import Paper from "./document-paper.svelte"
  import Field from "./document-field.svelte"

  let { order, customer, state }: { order: Order; customer: Customer | undefined; state: State } = $props()
  const muted = "text-muted-foreground print:text-neutral-500"
  const rule = "border-border print:border-neutral-200"

  const sku = (variantId: string) => state.products.flatMap((p) => p.variants).find((v) => v.id === variantId)?.sku
</script>

<Paper label={`Packing slip for order ${order.number}`}>
  <div class="flex flex-wrap items-start justify-between gap-6">
    <div class="flex flex-col gap-0.5">
      <span class="text-[17px] leading-tight font-semibold tracking-tight">{state.settings.name}</span>
      <span class={muted}>{addressLines(state.settings.address).join(", ")}</span>
    </div>
    <div class="flex flex-col items-start gap-1 sm:items-end sm:text-end">
      <span class="text-[24px] leading-none font-semibold tracking-tight">Packing slip</span>
      <span class="mt-1 font-medium tabular-nums">Order #{order.number}</span>
      <span class={cn("tabular-nums", muted)}>Placed {date(order.createdAt)}</span>
    </div>
  </div>

  <div class={cn("mt-8 grid gap-6 border-t pt-6 sm:grid-cols-[minmax(0,1fr)_auto]", rule)}>
    <Field label="Ship to">
      <span class="mt-1 text-[18px] leading-snug font-semibold">{customer?.name ?? "Customer"}</span>
      {#if customer?.company}
        <span class="text-[15px] leading-snug">{customer.company}</span>
      {/if}
      {#each addressLines(order.address) as line}
        <span class="text-[15px] leading-snug">
          {line}
        </span>
      {/each}
    </Field>
    <Field label="Shipping" class="sm:text-end">
      <span class="font-medium">{order.shippingMethod}</span>
      <span class={cn("tabular-nums", muted)}>{order.tracking ? `${order.tracking.carrier} ${order.tracking.number}` : "Tracking added on dispatch"}</span>
    </Field>
  </div>

  <table class="mt-8 w-full border-collapse" aria-label={`Items in order ${order.number}`}>
    <thead>
      <tr class={cn("border-b text-[10.5px] tracking-wide uppercase", rule, muted)}>
        <th class="w-9 pb-2 text-start font-medium">
          <span class="sr-only">Packed</span>
        </th>
        <th class="pb-2 text-start font-medium">Item</th>
        <th class="w-14 pb-2 text-end font-medium">Qty</th>
      </tr>
    </thead>
    <tbody>
      {#each order.lines as line (line.variantId)}
        <tr class={cn("border-b", rule)}>
          <td class="py-3 align-middle">
            <Checkbox aria-label={`Packed: ${line.name}, ${line.variantTitle}`} class="print:shadow-[inset_0_0_0_1px_#999]" />
          </td>
          <td class="py-3">
            <span class="flex items-center gap-3">
              <img src={line.photo} alt="" class="size-11 shrink-0 rounded-[4px] object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <span class="flex min-w-0 flex-col">
                <span class="font-medium">{line.name}</span>
                <span class={muted}>{line.variantTitle}</span>
                <span class={cn("font-mono text-[10.5px]", muted)}>{sku(line.variantId)}</span>
              </span>
            </span>
          </td>
          <td class="py-3 text-end text-[16px] font-semibold tabular-nums">{line.quantity}</td>
        </tr>
      {/each}
    </tbody>
  </table>

  <div class="mt-4 flex items-center justify-between gap-4">
    <span class={muted}>{plural(itemsIn(order), "item")} in this parcel</span>
    <span class={cn("tabular-nums", muted)}>Packed by ______________</span>
  </div>

  <div class={cn("mt-auto flex flex-col gap-1 border-t pt-5", rule, muted)}>
    <span>Thank you for buying from {state.settings.name}. Anything not right? Write to {state.settings.email} within 30 days.</span>
  </div>
</Paper>
