<script setup lang="ts">
import { computed, shallowRef } from "vue"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { RadioGroup } from "@/components/keyframery/radio"
import { Stepper, StepperList, StepperPanel } from "@/components/keyframery/stepper"
import { type Address, type Channel, type OrderLine } from "../data"
import { money } from "../format"
import { pageStack, PageHeader } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import CustomerStep from "./CustomerStep.vue"
import ItemsStep from "./ItemsStep.vue"
import ShippingStep from "./ShippingStep.vue"
import RadioTile from "./RadioTile.vue"
import Summary from "./Summary.vue"

defineOptions({ inheritAttrs: false })

const STEPS = [
  { value: "customer", label: "Customer" },
  { value: "items", label: "Prints" },
  { value: "shipping", label: "Shipping" },
  { value: "review", label: "Review" },
]

type Ship = "standard" | "collect"

/** Shipping as the shop charges it: wholesale goes by insured courier, retail is free from €150. */
function shippingFor(country: string, subtotal: number, channel: Channel, ship: Ship) {
  if (ship === "collect") return { cost: 0, method: "Collected from the studio" }
  if (channel === "wholesale") return { cost: 1800, method: "Courier, insured" }
  if (subtotal >= 15000) return { cost: 0, method: country === "Ireland" ? "An Post, tracked (free)" : "DHL Express (free)" }
  return country === "Ireland" ? { cost: 600, method: "An Post, tracked" } : { cost: 1200, method: "DHL Express" }
}

const { state, actions } = useStore()
const router = useRouter()
const step = shallowRef("customer")
const customerId = shallowRef<string | null>(router.query.get("customer"))
const lines = shallowRef<OrderLine[]>([])
const address = shallowRef<Address | null>(null)
const ship = shallowRef<Ship>("standard")
const paid = shallowRef<"paid" | "invoice">("paid")
const errors = shallowRef<Record<string, string>>({})
const customer = computed(() => state.customers.find((c) => c.id === customerId.value))
const channel = computed<Channel>(() => customer.value?.company ? "wholesale" : "online")
const to = computed(() => address.value ?? customer.value?.address ?? null)
const subtotal = computed(() => lines.value.reduce((sum, l) => sum + l.price * l.quantity, 0))
const shipping = computed(() => shippingFor(to.value?.country ?? "Ireland", subtotal.value, channel.value, ship.value))
const total = computed(() => subtotal.value + shipping.value.cost)
const index = computed(() => STEPS.findIndex((s) => s.value === step.value))
function check(at: string) {
  const next: Record<string, string> = {}
  if (at === "customer" && !customer.value) next.customer = "Choose who the order is for."
  if (at === "items" && !lines.value.length) next.items = "Add at least one print."
  if (at === "shipping" && ship.value === "standard" && to.value) {
    if (!to.value.line1.trim()) next.line1 = "Enter the street address."
    if (!to.value.city.trim()) next.city = "Enter the town or city."
    if (!to.value.country.trim()) next.country = "Enter the country."
  }
  errors.value = next
  return !Object.keys(next).length
}
function go(value: string) {
  const target = STEPS.findIndex((s) => s.value === value)
  if (target > index.value && !STEPS.slice(index.value, target).every((s) => check(s.value))) return
  errors.value = {}
  step.value = value
}
function create() {
  const buyer = customer.value
  const destination = to.value
  if (!buyer || !destination || !STEPS.slice(0, 3).every((s) => check(s.value))) return
  const now = new Date().toISOString()
  const number = actions.createOrder({
    customerId: buyer.id,
    createdAt: now,
    channel: channel.value,
    lines: lines.value,
    subtotal: subtotal.value,
    discount: 0,
    shipping: shipping.value.cost,
    shippingMethod: shipping.value.method,
    tax: Math.round((total.value * 23) / 123),
    total: total.value,
    refunded: 0,
    payment: paid.value === "paid" ? "paid" : "pending",
    fulfilment: "unfulfilled",
    status: "open",
    address: destination,
  })
  router.navigate(`/orders/${number}`)
}

const shippingOptions = computed(() => {
  const standard = shippingFor(to.value?.country ?? "Ireland", subtotal.value, channel.value, "standard")
  return [
    { value: "standard" as const, label: standard.method, cost: standard.cost },
    { value: "collect" as const, label: "Collected from the studio", cost: 0 },
  ]
})

function chooseCustomer(id: string | null) {
  customerId.value = id
  address.value = null
  errors.value = {}
}
function updateLines(next: OrderLine[]) {
  lines.value = next
  errors.value = {}
}
function updateAddress(next: Address) {
  address.value = next
  errors.value = {}
}
function updateShip(next: Ship) {
  ship.value = next
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :back='{ to: "/orders", label: "Back to orders" }' title="Create order" description="For an order taken by phone, by email or at a fair." />
    <Stepper aria-label="Create order" :steps="STEPS" :value="step" @value-change="go" class="flex flex-col gap-[var(--br-section)]">
      <Card class="py-4"><CardContent><StepperList /></CardContent></Card>
      <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card class="min-w-0">
          <div class="grid *:[grid-area:1/1]">
            <StepperPanel value="customer">
              <CustomerStep :customer-id="customerId" @change="chooseCustomer" :error="errors.customer" />
            </StepperPanel>
            <StepperPanel value="items">
              <ItemsStep :lines="lines" :set-lines="updateLines" :wholesale='channel === "wholesale"' :error="errors.items" />
            </StepperPanel>
            <StepperPanel value="shipping">
              <ShippingStep
                :ship="ship"
                :set-ship="updateShip"
                :address="to"
                :set-address="updateAddress"
                :errors="errors"
                :options="shippingOptions"
              />
            </StepperPanel>
            <StepperPanel value="review">
              <CardHeader>
                <CardTitle>How is it paid?</CardTitle>
                <CardDescription>Mark it paid if you took the money, or send an invoice due in 30 days.</CardDescription>
              </CardHeader>
              <CardContent>
                <RadioGroup aria-label="Payment" :value="paid" @value-change='(v: unknown) => paid = v as "paid" | "invoice"' class="grid gap-2 sm:grid-cols-2">
                  <RadioTile value="paid" title="Paid" hint="Card on the phone, cash or bank transfer." />
                  <RadioTile value="invoice" title="Send an invoice" :hint='customer ? `To ${customer.email}` : "To the customer"' />
                </RadioGroup>
              </CardContent>
            </StepperPanel>
          </div>
          <CardContent class="mt-2 flex items-center justify-between border-t border-border pt-4">
            <Button variant="ghost" :disabled="index === 0" @click="() => go(STEPS[index - 1].value)">Back</Button>
            <Button v-if="index < STEPS.length - 1" variant="primary" @click="() => go(STEPS[index + 1].value)">Continue</Button>
            <Button v-else variant="primary" @click="create">Create order · {{ money(total) }}</Button>
          </CardContent>
        </Card>
        <Summary :customer="customer" :channel="channel" :lines="lines" :subtotal="subtotal" :shipping="shipping" :total="total" />
      </div>
    </Stepper>
  </div>
</template>
