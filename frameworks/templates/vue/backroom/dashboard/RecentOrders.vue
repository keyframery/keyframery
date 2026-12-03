<script setup lang="ts">
import { computed, createTextVNode } from "vue"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/keyframery/avatar"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Order } from "../data"
import { ago, initials, money, plural } from "../format"
import { itemsIn, linkLook } from "../kit"
import { linkProps, useRouter } from "../router"
import { CHANNEL_LABEL, customerOf, useStore } from "../store"
import OrderStatusBadges from "./OrderStatusBadges.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ orders: Order[] }>()
const { state } = useStore()
const router = useRouter()
const rows = computed(() => props.orders.map((order) => ({ order, customer: customerOf(state, order.customerId), to: `/orders/${order.number}` })))

// The agent derives row context from text nodes. React gives the prefix and number separate nodes.
const OrderNumber = ({ number }: { number: number }) => [createTextVNode("#"), createTextVNode(String(number))]
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader>
      <CardTitle>Recent orders</CardTitle>
      <CardDescription>The six newest, from every channel</CardDescription>
      <CardAction v-if="router.exists('/orders')">
        <Button size="sm">
          <template #render="{ props, children }"><a @click="linkProps(router, '/orders').onClick($event)" v-bind="props" :href="router.href('/orders')"><component :is="children" /></a></template>
          All orders
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
      <Table aria-label="Recent orders" class="w-full min-w-[640px] [--table-height:var(--br-row-tall,3.5rem)]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">Order</TableHead>
            <TableHead class="text-start">Customer</TableHead>
            <TableHead class="hidden text-start md:table-cell">Channel</TableHead>
            <TableHead class="text-start">Status</TableHead>
            <TableHead class="text-end">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="{ order, customer, to } in rows" :key="order.number">
            <TableCell>
              <div class="flex flex-col gap-1">
                <Button v-if="router.exists(to)" variant="ghost" size="sm" :class="`${linkLook} self-start`">
                  <template #render="{ props, children }"><a @click="linkProps(router, to).onClick($event)" v-bind="props" :href="router.href(to)"><component :is="children" /></a></template>
                  <OrderNumber :number="order.number" />
                </Button>
                <span v-else class="text-[13px] leading-none font-semibold tabular-nums"><OrderNumber :number="order.number" /></span>
                <span class="text-[12px] leading-none text-muted-foreground tabular-nums">{{ ago(order.createdAt) }}</span>
              </div>
            </TableCell>
            <TableCell>
              <div class="flex min-w-0 items-center gap-2.5">
                <Avatar size="sm">
                  <AvatarImage v-if="customer?.avatar" :src="customer.avatar" alt="" />
                  <AvatarFallback>{{ initials(customer?.name ?? '') }}</AvatarFallback>
                </Avatar>
                <div class="flex min-w-0 flex-col gap-1">
                  <span class="truncate text-[13px] leading-none font-medium">{{ customer?.name }}</span>
                  <span class="truncate text-[12px] leading-none text-muted-foreground">{{ customer?.company ?? `${customer?.address.city}, ${customer?.address.country}` }}</span>
                </div>
              </div>
            </TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{{ CHANNEL_LABEL[order.channel] }}</TableCell>
            <TableCell><OrderStatusBadges :order="order" /></TableCell>
            <TableCell class="text-end">
              <div class="flex flex-col items-end gap-1">
                <span class="text-[13px] leading-none font-medium tabular-nums">{{ money(order.total) }}</span>
                <span class="text-[12px] leading-none text-muted-foreground">{{ plural(itemsIn(order), 'item') }}</span>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
