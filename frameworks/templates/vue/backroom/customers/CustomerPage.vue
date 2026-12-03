<script setup lang="ts">
import { Mail, Pencil, Plus, ShoppingBag, X } from "@lucide/vue"
import { computed, mergeProps, ref, watch, type FunctionalComponent } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import {
  DescriptionList,
  DescriptionListActions,
  DescriptionListCopy,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
  DescriptionListValue,
} from "@/components/keyframery/description-list"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import { Stat, StatGroup, StatLabel, StatValue } from "@/components/keyframery/stat"
import { Switch } from "@/components/keyframery/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"
import { Textarea } from "@/components/keyframery/textarea"

import { historyOf } from "../customers"
import { ErrorPage } from "../errors"
import { count, date, money, moneyWhole, plural, when } from "../format"
import { FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PaymentBadge, PersonAvatar, textNodes } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import CustomerDialog from "./CustomerDialog.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const customer = computed(() => state.customers.find((c) => c.id === props.id))
const history = computed(() => historyOf(state.orders, props.id))
const editing = ref(false)
const note = ref(customer.value?.note ?? "")
const tag = ref("")
watch(() => props.id, () => {
  note.value = customer.value?.note ?? ""
  tag.value = ""
  editing.value = false
})

function addTag() {
  const current = customer.value
  const next = tag.value.trim()
  if (current && next && !current.tags.some((t) => t.toLowerCase() === next.toLowerCase())) {
    actions.updateCustomer(current.id, { tags: [...current.tags, next] }, "Tag added")
  }
  tag.value = ""
}

const lastOrderAge = computed(() => history.value.last ? Math.round((Date.now() - Date.parse(history.value.last)) / 86_400_000) : 0)
const encodeQuery = (email: string) => encodeURIComponent(email)

/* Keep the prefix and number as separate text nodes, as React does, for the SDK's row summary. */
const OrderNumber: FunctionalComponent<{ number: number }> = ({ number }) => textNodes("#", number)
</script>

<template>
  <ErrorPage v-if="!customer" code="404" />
  <div v-else :class="pageStack">
    <PageHeader
      :back="{ to: '/customers', label: 'Back to customers' }"
      :title="customer.name"
      :description="`${customer.company ? `${customer.company} · ` : ''}${customer.address.city}, ${customer.address.country} · customer since ${date(customer.createdAt)}`"
    >
      <template #lead><PersonAvatar :person="customer" size="lg" /></template>
      <template #badges><Badge v-if="customer.company" variant="secondary">Wholesale</Badge></template>
      <template #actions>
        <Button>
          <template #render="{ props: button, children }">
            <a v-bind="button" :href="`mailto:${customer.email}`"><component :is="children" /></a>
          </template>
          <Mail v-bind="icon" />
          Email
        </Button>
        <Button @click="editing = true">
          <Pencil v-bind="icon" />
          Edit
        </Button>
        <Button v-if="router.exists('/orders/new')" variant="primary">
          <template #render="{ props: button, children }">
            <a v-bind="mergeProps(button, linkProps(router, `/orders/new?customer=${customer.id}`))"><component :is="children" /></a>
          </template>
          <Plus v-bind="icon" />
          Create order
        </Button>
      </template>
    </PageHeader>

    <StatGroup :aria-label="`${customer.name} in figures`">
      <Stat label="Lifetime value" :value="history.spent / 100" :format-value="(v) => moneyWhole(Math.round(v * 100))">
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Orders" :value="history.count" :format-value="count">
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Average order" :value="history.average / 100" :format-value="(v) => money(Math.round(v * 100))">
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Last order" :value="lastOrderAge" :format-value="(v) => history.last ? (v < 1 ? 'Today' : `${plural(v, 'day')} ago`) : 'None'">
        <StatLabel />
        <StatValue />
      </Stat>
    </StatGroup>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card class="gap-3">
          <CardHeader>
            <CardTitle>Orders</CardTitle>
            <CardDescription>{{ plural(history.orders.length, "order") }}, newest first</CardDescription>
          </CardHeader>
          <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
            <Table v-if="history.orders.length" :aria-label="`Orders from ${customer.name}`" class="w-full min-w-[560px]">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-start">Order</TableHead>
                  <TableHead class="text-start">Date</TableHead>
                  <TableHead class="text-start">Status</TableHead>
                  <TableHead class="hidden text-end md:table-cell">Items</TableHead>
                  <TableHead class="text-end">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="order in history.orders.slice(0, 12)" :key="order.number">
                  <TableCell>
                    <InlineLink :to="`/orders/${order.number}`" :label="`Order ${order.number}`"><OrderNumber :number="order.number" /></InlineLink>
                  </TableCell>
                  <TableCell class="text-muted-foreground tabular-nums">{{ when(order.createdAt) }}</TableCell>
                  <TableCell>
                    <span class="flex gap-1.5">
                      <PaymentBadge :order="order" />
                      <FulfilmentBadge :order="order" />
                    </span>
                  </TableCell>
                  <TableCell class="hidden text-end tabular-nums md:table-cell">{{ itemsIn(order) }}</TableCell>
                  <TableCell class="text-end font-medium tabular-nums">{{ money(order.total) }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Empty v-else class="py-8">
              <EmptyHeader>
                <EmptyTitle>No orders yet</EmptyTitle>
                <EmptyDescription>Their first order will show here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CardContent>
          <CardContent v-if="history.orders.length > 12 && router.exists('/orders')">
            <Button size="sm">
              <template #render="{ props: button, children }">
                <a v-bind="mergeProps(button, linkProps(router, `/orders?q=${encodeQuery(customer.email)}`))"><component :is="children" /></a>
              </template>
              <ShoppingBag v-bind="icon" />
              All {{ count(history.orders.length) }} orders
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Note</CardTitle>
            <CardDescription>Only the team sees it.</CardDescription>
            <CardAction>
              <Button size="sm" :disabled="note === customer.note" @click="actions.updateCustomer(customer.id, { note }, 'Note saved')">Save note</Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Textarea v-model:value="note" aria-label="Note about this customer" :rows="3" placeholder="Framing preferences, gallery contact, anything worth remembering" />
          </CardContent>
        </Card>
      </div>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
          <CardContent>
            <DescriptionList aria-label="Contact">
              <DescriptionListItem>
                <DescriptionListTerm>Email</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue class="truncate">{{ customer.email }}</DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Phone</DescriptionListTerm>
                <DescriptionListDetails><DescriptionListValue>{{ customer.phone ?? "Not given" }}</DescriptionListValue></DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Address</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue>{{ [customer.address.line1, `${customer.address.city} ${customer.address.postcode}`.trim(), customer.address.country].filter(Boolean).join(", ") }}</DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tags</CardTitle>
            <CardDescription>Group customers in the list and in exports.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-3">
            <ul v-if="customer.tags.length" class="flex flex-wrap gap-1.5" aria-label="Tags">
              <li v-for="item in customer.tags" :key="item">
                <Badge variant="outline" class="gap-1 pe-0.5">
                  {{ item }}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    :aria-label="`Remove the ${item} tag`"
                    class="size-4 rounded-full [&_svg]:size-3"
                    @click="actions.updateCustomer(customer.id, { tags: customer.tags.filter((tag) => tag !== item) }, 'Tag removed')"
                  >
                    <X v-bind="icon" />
                  </Button>
                </Badge>
              </li>
            </ul>
            <form class="flex gap-2" @submit.prevent="addTag">
              <Input v-model="tag" aria-label="New tag" placeholder="Add a tag" />
              <Button type="submit" :disabled="!tag.trim()">Add</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <label class="flex items-center justify-between gap-4 text-[13px]">
              <span class="flex flex-col gap-0.5">
                <span class="font-medium">Email newsletter</span>
                <span class="text-[12px] text-muted-foreground">{{ customer.marketing ? "Agreed to receive the newsletter." : "Has not agreed to marketing email." }}</span>
              </span>
              <Switch :checked="customer.marketing" @update:checked="(next) => actions.updateCustomer(customer.id, { marketing: next === true }, next ? 'Subscribed to the newsletter' : 'Unsubscribed')" />
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
    <CustomerDialog :open="editing" :customer="customer" @close="editing = false" />
  </div>
</template>
