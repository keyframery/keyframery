<script lang="ts">
  import { Ban, Copy, FileText, Mail, MoreHorizontal, PackageOpen, Receipt, RotateCcw, Truck } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DescriptionList, DescriptionListActions, DescriptionListCopy, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "$lib/components/keyframery/description-list"
  import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Separator } from "$lib/components/keyframery/separator"
  import { Stepper, StepperList } from "$lib/components/keyframery/stepper"
  import type { Order } from "./data"
  import { ErrorPage } from "./errors"
  import { date, money, plural, time } from "./format"
  import { FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PAYMENT, PaymentBadge, PersonAvatar, PrintPhoto } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { CHANNEL_LABEL, customerOf, orderByNumber, toaster, useStore } from "./store.svelte"
  import OrderTimeline from "./order-timeline.svelte"
  import FulfilDialog from "./fulfil-dialog.svelte"
  import RefundDialog from "./refund-dialog.svelte"
  import CancelDialog from "./cancel-dialog.svelte"

  let { number }: { number: number } = $props()
  const STEPS = [
    { value: "placed", label: "Placed" },
    { value: "paid", label: "Paid" },
    { value: "sent", label: "Sent" },
    { value: "delivered", label: "Delivered" },
  ]

  /** The step the order is waiting on: everything before it is done. A delivered order rests on its last step. */
  function progressOf(o: Order) {
    const reached = o.events.some((e) => e.kind === "delivered") ? 3 : o.fulfilment === "fulfilled" ? 2 : o.payment !== "pending" && o.payment !== "voided" ? 1 : 0
    return STEPS[Math.min(reached + 1, STEPS.length - 1)].value
  }

  const store = useStore()
  const { actions: orderActions } = store
  const snapshot = $derived(store.state)
  const router = useRouter()
  const order = $derived(Number.isFinite(number) ? orderByNumber(snapshot, number) : undefined)
  let panel = $state<"fulfil" | "refund" | "cancel" | null>(null)
  const customer = $derived(order ? customerOf(snapshot, order.customerId) : undefined)
  const customerOrders = $derived(order ? snapshot.orders.filter((o) => o.customerId === order?.customerId) : [])
  const cancelled = $derived(order?.status === "cancelled")
  const refundable = $derived(!order || cancelled ? 0 : order.total - order.refunded)
  const canFulfil = $derived(!cancelled && order?.fulfilment === "unfulfilled")
</script>

{#if !order}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <PageHeader back={{ to: "/orders", label: "Back to orders" }}>
      {#snippet title()}
        <span class="tabular-nums">#{order.number}</span>
      {/snippet}
      {#snippet badges()}
        <PaymentBadge order={order} />
        <FulfilmentBadge order={order} />
      {/snippet}
      {#snippet description()}
        {date(order.createdAt)} at {time(order.createdAt)} · {CHANNEL_LABEL[order.channel]}
      {/snippet}
      {#snippet actions()}
        <Button disabled={refundable <= 0} onclick={() => panel = "refund"}>
          <RotateCcw {...icon} />
          Refund
        </Button>
        {#if canFulfil}
          <Button variant="primary" onclick={() => panel = "fulfil"}>
            <Truck {...icon} />
            Fulfil order
          </Button>
        {/if}
        <Menu>
          <MenuTrigger aria-label="More actions">
            {#snippet render({ props })}
              <Button size="icon" {...props}>
                <MoreHorizontal {...icon} />
              </Button>
            {/snippet}
          </MenuTrigger>
          <MenuContent align="end" class="w-56">
            {#if order.payment === "pending" && !cancelled}
              <MenuItem value="paid" onSelect={() => orderActions.markPaid(order.number)}>
                <MenuItemIcon>
                  <Receipt {...icon} />
                </MenuItemIcon>
                Mark as paid
              </MenuItem>
            {/if}
            <MenuItem value="copy-link" onSelect={() => {
                void navigator.clipboard?.writeText(window.location.origin + router.href(`/orders/${order.number}`))
                toaster.success("Link copied", { description: `Order #${order.number}` })
              }}>
              <MenuItemIcon>
                <Copy {...icon} />
              </MenuItemIcon>
              Copy link to order
            </MenuItem>
            {#if router.exists(`/orders/${order.number}/invoice`)}
              {@const link = linkProps(router, `/orders/${order.number}/invoice`)}
              <MenuItem value="invoice" onclick={link.onclick}>
                {#snippet render({ props, state, children })}
                  <a {...props} href={link.href}>{@render children?.(state)}</a>
                {/snippet}
                <MenuItemIcon>
                  <FileText {...icon} />
                </MenuItemIcon>
                Print invoice
              </MenuItem>
            {/if}
            {#if router.exists(`/orders/${order.number}/packing-slip`)}
              {@const link = linkProps(router, `/orders/${order.number}/packing-slip`)}
              <MenuItem value="packing-slip" onclick={link.onclick}>
                {#snippet render({ props, state, children })}
                  <a {...props} href={link.href}>{@render children?.(state)}</a>
                {/snippet}
                <MenuItemIcon>
                  <PackageOpen {...icon} />
                </MenuItemIcon>
                Print packing slip
              </MenuItem>
            {/if}
            {#if customer}
              <MenuItem value="email">
                {#snippet render({ props, state, children })}
                  <a {...props} href={`mailto:${customer.email}?subject=${encodeURIComponent(`Your order #${order.number}`)}`}>{@render children?.(state)}</a>
                {/snippet}
                <MenuItemIcon>
                  <Mail {...icon} />
                </MenuItemIcon>
                Email the customer
              </MenuItem>
            {/if}
            <MenuSeparator />
            <MenuItem value="cancel" destructive disabled={cancelled} onSelect={() => panel = "cancel"}>
              <MenuItemIcon>
                <Ban {...icon} />
              </MenuItemIcon>
              Cancel order
            </MenuItem>
          </MenuContent>
        </Menu>
      {/snippet}
    </PageHeader>

    {#if !cancelled}
      <Card class="py-4">
        <CardContent>
          <Stepper aria-label="Order progress" interactive={false} value={progressOf(order)} steps={STEPS}>
            <StepperList />
          </Stepper>
        </CardContent>
      </Card>
    {/if}

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>{plural(itemsIn(order), "print")}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col">
            {#each order.lines as line, i (line.variantId)}
              {#if i > 0}
                <Separator class="my-3" />
              {/if}
              <div class="flex items-center gap-3">
                <PrintPhoto src={line.photo} class="size-12" />
                <div class="flex min-w-0 flex-1 flex-col gap-1">
                  <InlineLink to={`/products/${line.productId}`} class="self-start">
                    {line.name}
                  </InlineLink>
                  <span class="text-[12px] text-muted-foreground">{line.variantTitle}</span>
                </div>
                <span class="text-[13px] text-muted-foreground tabular-nums">
                  {money(line.price)} × {line.quantity}
                </span>
                <span class="w-20 text-end text-[13px] font-medium tabular-nums">{money(line.price * line.quantity)}</span>
              </div>
            {/each}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
            <CardDescription>{PAYMENT[order.payment].label}</CardDescription>
            {#if order.payment === "pending" && !cancelled}
              <CardAction>
                <Button size="sm" onclick={() => orderActions.markPaid(order.number)}>
                  Mark as paid
                </Button>
              </CardAction>
            {/if}
          </CardHeader>
          <CardContent>
            <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-[13px] tabular-nums">
              <dt class="text-muted-foreground">Subtotal</dt>
              <dd class="text-end">{money(order.subtotal)}</dd>
              {#if order.discount > 0}
                <dt class="text-muted-foreground">Discount{order.discountCode ? ` (${order.discountCode})` : ""}</dt>
                <dd class="text-end">−{money(order.discount)}</dd>
              {/if}
              <dt class="text-muted-foreground">Shipping · {order.shippingMethod}</dt>
              <dd class="text-end">{money(order.shipping)}</dd>
              <dt class="text-muted-foreground">VAT included (23%)</dt>
              <dd class="text-end">{money(order.tax)}</dd>
              <div aria-hidden="true" class="col-span-2 my-0.5 border-t border-border"></div>
              <dt class="font-semibold">Total</dt>
              <dd class="text-end font-semibold">{money(order.total)}</dd>
              {#if order.refunded > 0}
                <dt class="text-muted-foreground">Refunded</dt>
                <dd class="text-end text-destructive">−{money(order.refunded)}</dd>
                <dt class="font-medium">Net</dt>
                <dd class="text-end font-medium">{money(order.total - order.refunded)}</dd>
              {/if}
            </dl>
          </CardContent>
        </Card>

        <OrderTimeline order={order} />
      </div>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        {#if customer}
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent class="flex flex-col gap-4">
              <div class="flex items-center gap-3">
                <PersonAvatar person={customer} size="lg" />
                <div class="flex min-w-0 flex-col gap-0.5">
                  <InlineLink to={`/customers/${customer.id}`} class="self-start">
                    {customer.name}
                  </InlineLink>
                  <span class="text-[12px] text-muted-foreground">
                    {plural(customerOrders.length, "order")}
                    {customer.company ? ` · ${customer.company}` : ""}
                  </span>
                </div>
              </div>
              <DescriptionList aria-label="Contact">
                <DescriptionListItem>
                  <DescriptionListTerm>Email</DescriptionListTerm>
                  <DescriptionListDetails>
                    <DescriptionListValue class="truncate">{customer.email}</DescriptionListValue>
                    <DescriptionListActions>
                      <DescriptionListCopy />
                    </DescriptionListActions>
                  </DescriptionListDetails>
                </DescriptionListItem>
                {#if customer.phone}
                  <DescriptionListItem>
                    <DescriptionListTerm>Phone</DescriptionListTerm>
                    <DescriptionListDetails>
                      <DescriptionListValue>{customer.phone}</DescriptionListValue>
                    </DescriptionListDetails>
                  </DescriptionListItem>
                {/if}
              </DescriptionList>
            </CardContent>
          </Card>
        {/if}
        <Card>
          <CardHeader>
            <CardTitle>Shipping</CardTitle>
            <CardDescription>{order.shippingMethod}</CardDescription>
          </CardHeader>
          <CardContent>
            <DescriptionList aria-label="Shipping">
              <DescriptionListItem>
                <DescriptionListTerm>Address</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue>
                    {order.address.line1}, {order.address.city} {order.address.postcode}, {order.address.country}
                  </DescriptionListValue>
                  <DescriptionListActions>
                    <DescriptionListCopy />
                  </DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Tracking</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue>{order.tracking ? `${order.tracking.carrier} ${order.tracking.number}` : cancelled ? "Not sent" : "Not sent yet"}</DescriptionListValue>
                  {#if order.tracking}
                    <DescriptionListActions>
                      <DescriptionListCopy />
                    </DescriptionListActions>
                  {/if}
                </DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
      </div>
    </div>

    <FulfilDialog order={panel === "fulfil" ? order : null} onClose={() => panel = null} />
    <RefundDialog order={panel === "refund" ? order : null} onClose={() => panel = null} />
    <CancelDialog order={panel === "cancel" ? order : null} onClose={() => panel = null} />
  </div>
{/if}
