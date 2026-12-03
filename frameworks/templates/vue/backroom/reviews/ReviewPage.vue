<script setup lang="ts">
import { Eye, EyeOff } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"

import { ErrorPage } from "../errors"
import { date, day, money, plural, when } from "../format"
import { icon, InlineLink, pageStack, PageHeader, PersonAvatar, PrintPhoto } from "../kit"
import { shown, starsLabel } from "../reviews"
import { useRouter } from "../router"
import { customerOf, orderByNumber, useStore } from "../store"
import ReplyBox from "./ReplyBox.vue"
import ReviewBadge from "./ReviewBadge.vue"
import Stars from "./Stars.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const router = useRouter()
const review = computed(() => state.reviews.find((r) => r.id === props.id))
const product = computed(() => state.products.find((p) => p.id === review.value?.productId))
const variant = computed(() => product.value?.variants.find((v) => v.id === review.value?.variantId))
const customer = computed(() => review.value ? customerOf(state, review.value.customerId) : undefined)
const order = computed(() => review.value ? orderByNumber(state, review.value.orderNumber) : undefined)
const line = computed(() => order.value?.lines.find((l) => l.variantId === review.value?.variantId))
const delivered = computed(() => order.value?.events.find((e) => e.kind === "delivered"))
const forPrint = computed(() => shown(state).filter((r) => r.productId === review.value?.productId))
const printAverage = computed(() => forPrint.value.length ? forPrint.value.reduce((sum, r) => sum + r.rating, 0) / forPrint.value.length : 0)
const distribution = computed(() => [5, 4, 3, 2, 1].map((n) => ({ n, count: forPrint.value.filter((r) => r.rating === n).length })))
const hidden = computed(() => review.value?.status === "hidden")
</script>

<template>
  <ErrorPage v-if="!review" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: '/reviews', label: 'Back to reviews' }" :title="review.title">
      <template #badges><ReviewBadge :review="review" /></template>
      <template #description>{{ product?.name }} · {{ starsLabel(review.rating) }} · {{ date(review.createdAt) }}</template>
      <template #actions>
        <Button
          :data-agent-confirm="hidden ? undefined : `Hides a customer's review from the shop`"
          @click="actions.setReviewStatus(review.id, hidden ? 'published' : 'hidden')"
        >
          <Eye v-if="hidden" v-bind="icon" />
          <EyeOff v-else v-bind="icon" />
          {{ hidden ? "Publish review" : "Hide from the shop" }}
        </Button>
      </template>
    </PageHeader>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card class="min-w-0 self-start">
        <CardContent class="flex flex-col gap-5">
          <div class="flex items-center gap-3">
            <PersonAvatar :person="customer" size="md" />
            <div class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="truncate text-[13px] font-medium">{{ customer?.name }}</span>
              <span class="truncate text-[12px] text-muted-foreground">Verified buyer · {{ customer?.address.city }}, {{ customer?.address.country }}</span>
            </div>
            <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ when(review.createdAt) }}</span>
          </div>
          <div class="flex flex-col gap-2.5">
            <Stars :value="review.rating" size="md" class="-ms-0.5" />
            <p class="text-[15px] leading-[1.6] text-pretty">{{ review.body }}</p>
            <p v-if="hidden" class="text-[12px] text-muted-foreground">Hidden: only the team sees this review.</p>
          </div>
          <ReplyBox :key="review.id" :review="review" :auto-focus="router.query.get('reply') === '1'" />
        </CardContent>
      </Card>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card v-if="order">
          <CardHeader>
            <CardTitle>From order</CardTitle>
            <CardDescription>Placed {{ day(order.createdAt) }}{{ delivered ? ` · delivered ${day(delivered.at)}` : "" }}</CardDescription>
            <CardAction>
              <InlineLink :to="`/orders/${order.number}`" :label="`Order ${order.number}`" class="tabular-nums">#{{ order.number }}</InlineLink>
            </CardAction>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div v-if="line" class="flex items-center gap-3">
              <PrintPhoto :src="line.photo" class="size-12" />
              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <InlineLink :to="`/products/${line.productId}`" class="self-start">{{ line.name }}</InlineLink>
                <span class="text-[12px] text-muted-foreground">{{ variant ? `${variant.size} cm · ${variant.finish}` : line.variantTitle }}</span>
              </div>
              <span class="text-[13px] text-muted-foreground tabular-nums">{{ line.quantity > 1 ? `${line.quantity} × ` : "" }}{{ money(line.price) }}</span>
            </div>
            <div v-if="customer" class="flex items-center justify-between gap-3 border-t border-border pt-4 text-[13px]">
              <span class="text-muted-foreground">Customer</span>
              <InlineLink :to="`/customers/${customer.id}`">{{ customer.name }}</InlineLink>
            </div>
          </CardContent>
        </Card>

        <Card v-if="product">
          <CardHeader>
            <CardTitle>{{ product.name }}</CardTitle>
            <CardDescription>{{ forPrint.length ? `${printAverage.toFixed(1)} average from ${plural(forPrint.length, "review")}` : "No reviews in the shop yet" }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-2.5">
            <div v-for="{ n, count } in distribution" :key="n" class="flex items-center gap-3">
              <span class="w-12 shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ starsLabel(n) }}</span>
              <Meter :value="count" :max="Math.max(1, forPrint.length)" :aria-label="`${product.name}, ${starsLabel(n)}, ${count}`" class="min-w-0 flex-1">
                <MeterTrack class="h-1.5"><MeterIndicator /></MeterTrack>
              </Meter>
              <span class="w-6 shrink-0 text-end text-[12px] tabular-nums">{{ count }}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
