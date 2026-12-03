<script setup lang="ts">
import { computed, mergeProps, shallowRef } from "vue"
import { Ban, Copy, FileText, Mail, MoreHorizontal, PackageOpen, Receipt, RotateCcw, Truck } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { DescriptionList, DescriptionListActions, DescriptionListCopy, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "@/components/keyframery/description-list"
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/keyframery/menu"
import { Separator } from "@/components/keyframery/separator"
import { Stepper, StepperList } from "@/components/keyframery/stepper"
import type { Order } from "../data"
import { date, money, plural, time } from "../format"
import { FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PAYMENT, PaymentBadge, PersonAvatar, PrintPhoto, textNodes } from "../kit"
import { linkProps, useRouter } from "../router"
import { CHANNEL_LABEL, customerOf, useStore } from "../store"
import OrderTimeline from "./OrderTimeline.vue"
import FulfilDialog from "./FulfilDialog.vue"
import RefundDialog from "./RefundDialog.vue"
import CancelDialog from "./CancelDialog.vue"

defineOptions({ inheritAttrs: false })

/* ------------------------------------------------------------------ an order */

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

const { order } = defineProps<{ order: Order }>()
const { state, actions, toaster } = useStore()
const router = useRouter()
const panel = shallowRef<"fulfil" | "refund" | "cancel" | null>(null)
const customer = computed(() => customerOf(state, order.customerId))
const customerOrders = computed(() => state.orders.filter((o) => o.customerId === order.customerId))
const cancelled = computed(() => order.status === "cancelled")
const refundable = computed(() => cancelled.value ? 0 : order.total - order.refunded)
const canFulfil = computed(() => !cancelled.value && order.fulfilment === "unfulfilled")

const ShippingAddress = () => {
  const { line1, city, postcode, country } = order.address
  return textNodes(line1, ", ", city, " ", postcode, ", ", country)
}

function copyLink() {
  void navigator.clipboard?.writeText(window.location.origin + router.href(`/orders/${order.number}`))
  toaster.success("Link copied", { description: `Order #${order.number}` })
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :back='{ to: "/orders", label: "Back to orders" }'>
      <template #title>
        <span class="tabular-nums">#{{ order.number }}</span>
      </template>
      <template #badges>
        <PaymentBadge :order="order" />
        <FulfilmentBadge :order="order" />
      </template>
      <template #description>
        {{ date(order.createdAt) }} at {{ time(order.createdAt) }} · {{ CHANNEL_LABEL[order.channel] }}
      </template>
      <template #actions>
        <Button :disabled="refundable <= 0" @click='panel = "refund"'>
          <RotateCcw v-bind="icon" />
          Refund
        </Button>
        <Button v-if="canFulfil" variant="primary" @click='panel = "fulfil"'>
          <Truck v-bind="icon" />
          Fulfil order
        </Button>
        <Menu>
          <MenuTrigger>
            <template #render="{ props: partProps, children }">
              <Button v-bind="partProps" size="icon" aria-label="More actions"><component :is="children" /></Button>
            </template>
            <MoreHorizontal v-bind="icon" />
          </MenuTrigger>
          <MenuContent align="end" class="w-56">
            <MenuItem v-if='order.payment === "pending" && !cancelled' value="paid" @select="() => actions.markPaid(order.number)">
              <MenuItemIcon><Receipt v-bind="icon" /></MenuItemIcon>
              Mark as paid
            </MenuItem>
            <MenuItem
              value="copy-link"
              @select="copyLink"
            >
              <MenuItemIcon><Copy v-bind="icon" /></MenuItemIcon>
              Copy link to order
            </MenuItem>
            <MenuItem v-if="router.exists(`/orders/${order.number}/invoice`)" value="invoice">
              <template #render="{ props: partProps, children }">
                <a v-bind="mergeProps(partProps, linkProps(router, `/orders/${order.number}/invoice`))"><component :is="children" /></a>
              </template>
              <MenuItemIcon><FileText v-bind="icon" /></MenuItemIcon>
              Print invoice
            </MenuItem>
            <MenuItem v-if="router.exists(`/orders/${order.number}/packing-slip`)" value="packing-slip">
              <template #render="{ props: partProps, children }">
                <a v-bind="mergeProps(partProps, linkProps(router, `/orders/${order.number}/packing-slip`))"><component :is="children" /></a>
              </template>
              <MenuItemIcon><PackageOpen v-bind="icon" /></MenuItemIcon>
              Print packing slip
            </MenuItem>
            <MenuItem v-if="customer" value="email">
              <template #render="{ props: partProps, children }">
                <a v-bind="partProps" :href="`mailto:${customer.email}?subject=${encodeURIComponent(`Your order #${order.number}`)}`"><component :is="children" /></a>
              </template>
              <MenuItemIcon><Mail v-bind="icon" /></MenuItemIcon>
              Email the customer
            </MenuItem>
            <MenuSeparator />
            <MenuItem value="cancel" destructive :disabled="cancelled" @select='panel = "cancel"'>
              <MenuItemIcon><Ban v-bind="icon" /></MenuItemIcon>
              Cancel order
            </MenuItem>
          </MenuContent>
        </Menu>
      </template>
    </PageHeader>
    <Card v-if="!cancelled" class="py-4">
      <CardContent><Stepper aria-label="Order progress" :interactive="false" :value="progressOf(order)" :steps="STEPS"><StepperList /></Stepper></CardContent>
    </Card>
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader>
            <CardTitle>Items</CardTitle>
            <CardDescription>{{ plural(itemsIn(order), "print") }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col">
            <template v-for="(line, i) in order.lines" :key="line.variantId">
              <Separator v-if="i > 0" class="my-3" />
              <div class="flex items-center gap-3">
                <PrintPhoto :src="line.photo" class="size-12" />
                <div class="flex min-w-0 flex-1 flex-col gap-1">
                  <InlineLink :to="`/products/${line.productId}`" class="self-start">{{ line.name }}</InlineLink>
                  <span class="text-[12px] text-muted-foreground">{{ line.variantTitle }}</span>
                </div>
                <span class="text-[13px] text-muted-foreground tabular-nums">{{ money(line.price) }} × {{ line.quantity }}</span><span class="w-20 text-end text-[13px] font-medium tabular-nums">{{ money(line.price * line.quantity) }}</span>
              </div>
            </template>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
            <CardDescription>{{ PAYMENT[order.payment].label }}</CardDescription>
            <CardAction v-if='order.payment === "pending" && !cancelled'><Button size="sm" @click="() => actions.markPaid(order.number)">Mark as paid</Button></CardAction>
          </CardHeader>
          <CardContent>
            <dl class="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2.5 text-[13px] tabular-nums">
              <dt class="text-muted-foreground">Subtotal</dt>
              <dd class="text-end">{{ money(order.subtotal) }}</dd>
              <template v-if="order.discount > 0">
                <dt class="text-muted-foreground">Discount{{ order.discountCode ? ` (${order.discountCode})` : "" }}</dt>
                <dd class="text-end">−{{ money(order.discount) }}</dd>
              </template>
              <dt class="text-muted-foreground">Shipping · {{ order.shippingMethod }}</dt>
              <dd class="text-end">{{ money(order.shipping) }}</dd>
              <dt class="text-muted-foreground">VAT included (23%)</dt>
              <dd class="text-end">{{ money(order.tax) }}</dd>
              <div aria-hidden="true" class="col-span-2 my-0.5 border-t border-border" />
              <dt class="font-semibold">Total</dt>
              <dd class="text-end font-semibold">{{ money(order.total) }}</dd>
              <template v-if="order.refunded > 0">
                <dt class="text-muted-foreground">Refunded</dt>
                <dd class="text-end text-destructive">−{{ money(order.refunded) }}</dd>
                <dt class="font-medium">Net</dt>
                <dd class="text-end font-medium">{{ money(order.total - order.refunded) }}</dd>
              </template>
            </dl>
          </CardContent>
        </Card>
        <OrderTimeline :order="order" />
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card v-if="customer">
          <CardHeader><CardTitle>Customer</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="flex items-center gap-3">
              <PersonAvatar :person="customer" size="lg" />
              <div class="flex min-w-0 flex-col gap-0.5">
                <InlineLink :to="`/customers/${customer.id}`" class="self-start">{{ customer.name }}</InlineLink>
                <span class="text-[12px] text-muted-foreground">{{ plural(customerOrders.length, "order") }}{{ customer.company ? ` · ${customer.company}` : "" }}</span>
              </div>
            </div>
            <DescriptionList aria-label="Contact">
              <DescriptionListItem>
                <DescriptionListTerm>Email</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue class="truncate">{{ customer.email }}</DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem v-if="customer.phone">
                <DescriptionListTerm>Phone</DescriptionListTerm>
                <DescriptionListDetails><DescriptionListValue>{{ customer.phone }}</DescriptionListValue></DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Shipping</CardTitle>
            <CardDescription>{{ order.shippingMethod }}</CardDescription>
          </CardHeader>
          <CardContent>
            <DescriptionList aria-label="Shipping">
              <DescriptionListItem>
                <DescriptionListTerm>Address</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue><ShippingAddress /></DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Tracking</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue>{{ order.tracking ? `${order.tracking.carrier} ${order.tracking.number}` : cancelled ? "Not sent" : "Not sent yet" }}</DescriptionListValue>
                  <DescriptionListActions v-if="order.tracking"><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>
      </div>
    </div>
    <FulfilDialog :order='panel === "fulfil" ? order : null' @close="panel = null" />
    <RefundDialog :order='panel === "refund" ? order : null' @close="panel = null" />
    <CancelDialog :order='panel === "cancel" ? order : null' @close="panel = null" />
  </div>
</template>
