<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { RadioGroup } from "$lib/components/keyframery/radio"
  import { Stepper, StepperList, StepperPanel } from "$lib/components/keyframery/stepper"
  import { type Address, type Channel, type OrderLine } from "./data"
  import { money } from "./format"
  import { pageStack, PageHeader } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { untrack } from "svelte"
  import { STEPS, shippingFor, type Ship } from "./order-new"
  import CustomerStep from "./order-new-customer-step.svelte"
  import ItemsStep from "./order-new-items-step.svelte"
  import ShippingStep from "./order-new-shipping-step.svelte"
  import RadioTile from "./order-new-radio-tile.svelte"
  import Summary from "./order-new-summary.svelte"

  const store = useStore()
  const { actions } = store
  const snapshot = $derived(store.state)
  const router = useRouter()
  let step = $state("customer")
  let customerId = $state<string | null>(untrack(() => router.query.get("customer")))
  let lines = $state.raw<OrderLine[]>([])
  let address = $state.raw<Address | null>(null)
  let ship = $state<Ship>("standard")
  let paid = $state<"paid" | "invoice">("paid")
  let errors = $state.raw<Record<string, string>>({})
  const customer = $derived(snapshot.customers.find((c) => c.id === customerId))
  const channel: Channel = $derived(customer?.company ? "wholesale" : "online")
  const to = $derived(address ?? customer?.address ?? null)
  const subtotal = $derived(lines.reduce((sum, l) => sum + l.price * l.quantity, 0))
  const shipping = $derived(shippingFor(to?.country ?? "Ireland", subtotal, channel, ship))
  const total = $derived(subtotal + shipping.cost)
  const index = $derived(STEPS.findIndex((s) => s.value === step))
  const delivery = $derived(shippingFor(to?.country ?? "Ireland", subtotal, channel, "standard"))

  /* Each step checks its own part before the next one opens. */
  const check = (at: string) => {
    const next: Record<string, string> = {}
    if (at === "customer" && !customer) next.customer = "Choose who the order is for."
    if (at === "items" && !lines.length) next.items = "Add at least one print."
    if (at === "shipping" && ship === "standard" && to) {
      if (!to.line1.trim()) next.line1 = "Enter the street address."
      if (!to.city.trim()) next.city = "Enter the town or city."
      if (!to.country.trim()) next.country = "Enter the country."
    }
    errors = next
    return !Object.keys(next).length
  }
  const go = (value: string) => {
    const target = STEPS.findIndex((s) => s.value === value)
    if (target > index && !STEPS.slice(index, target).every((s) => check(s.value))) return
    errors = {}
    step = value
  }
  const create = () => {
    if (!customer || !to || !STEPS.slice(0, 3).every((s) => check(s.value))) return
    const now = new Date().toISOString()
    const number = actions.createOrder({
      customerId: customer.id,
      createdAt: now,
      channel,
      lines,
      subtotal,
      discount: 0,
      shipping: shipping.cost,
      shippingMethod: shipping.method,
      tax: Math.round((total * 23) / 123),
      total,
      refunded: 0,
      payment: paid === "paid" ? "paid" : "pending",
      fulfilment: "unfulfilled",
      status: "open",
      address: to,
    })
    router.navigate(`/orders/${number}`)
  }
</script>

<div class={pageStack}>
  <PageHeader back={{ to: "/orders", label: "Back to orders" }} title="Create order" description="For an order taken by phone, by email or at a fair." />
  <Stepper aria-label="Create order" steps={STEPS} value={step} onValueChange={go} class="flex flex-col gap-[var(--br-section)]">
    <Card class="py-4">
      <CardContent>
        <StepperList />
      </CardContent>
    </Card>
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card class="min-w-0">
        <div class="grid *:[grid-area:1/1]">
          <StepperPanel value="customer">
            <CustomerStep customerId={customerId} onChange={(id) => { customerId = id; address = null; errors = {} }} error={errors.customer} />
          </StepperPanel>
          <StepperPanel value="items">
            <ItemsStep lines={lines} setLines={(next) => { lines = next; errors = {} }} wholesale={channel === "wholesale"} error={errors.items} />
          </StepperPanel>
          <StepperPanel value="shipping">
            <ShippingStep ship={ship} setShip={(next) => { ship = next }} address={to} setAddress={(next) => { address = next; errors = {} }} errors={errors} options={[
                { value: "standard", label: delivery.method, cost: delivery.cost },
                { value: "collect", label: "Collected from the studio", cost: 0 },
              ]} />
          </StepperPanel>
          <StepperPanel value="review">
            <CardHeader>
              <CardTitle>How is it paid?</CardTitle>
              <CardDescription>Mark it paid if you took the money, or send an invoice due in 30 days.</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup aria-label="Payment" value={paid} onValueChange={(v) => { if (v) paid = v }} class="grid gap-2 sm:grid-cols-2">
                <RadioTile value="paid" title="Paid" hint="Card on the phone, cash or bank transfer." />
                <RadioTile value="invoice" title="Send an invoice" hint={customer ? `To ${customer.email}` : "To the customer"} />
              </RadioGroup>
            </CardContent>
          </StepperPanel>
        </div>
        <CardContent class="mt-2 flex items-center justify-between border-t border-border pt-4">
          <Button variant="ghost" disabled={index === 0} onclick={() => go(STEPS[index - 1].value)}>
            Back
          </Button>
          {#if index < STEPS.length - 1}
            <Button variant="primary" onclick={() => go(STEPS[index + 1].value)}>
              Continue
            </Button>
          {:else}
            <Button variant="primary" onclick={create}>
              Create order · {money(total)}
            </Button>
          {/if}
        </CardContent>
      </Card>
      <Summary customer={customer} channel={channel} lines={lines} subtotal={subtotal} shipping={shipping} total={total} />
    </div>
  </Stepper>
</div>
