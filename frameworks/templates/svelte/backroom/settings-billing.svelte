<script lang="ts">
  import { CreditCard, Download } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input, type InputProps } from "$lib/components/keyframery/input"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"
  import { Radio, RadioGroup } from "$lib/components/keyframery/radio"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { date, money } from "./format"
  import { csvCell, downloadText, icon, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  const PLANS = [
    { name: "Starter", price: 1900, seats: 2, hint: "2 staff seats, 300 orders a month" },
    { name: "Growth", price: 4900, seats: 8, hint: "8 staff seats, 1,000 orders a month" },
    { name: "Studio", price: 9900, seats: 20, hint: "20 staff seats, unlimited orders, priority support" },
  ]

  const store = useStore()
  const { actions } = store
  const current = $derived(store.state.plan)
  const payment = $derived(store.state.account.card)
  const seatsNeeded = $derived(store.state.team.length)
  let choosing = $state(false)
  let plan = $state(untrack(() => current.name))
  let replacing = $state(false)
  let form = $state({ number: "", expiry: "", cvc: "" })
  let errors = $state<Record<string, string>>({})

  function download(id: string, at: string, amount: number) {
    const s = store.state.settings
    const text = [
      ["Invoice", id],
      ["Date", date(at)],
      ["Billed to", s.legalName],
      ["Address", `${s.address.line1}, ${s.address.city} ${s.address.postcode}, ${s.address.country}`],
      ["VAT number", s.vatNumber],
      ["Description", `Backroom ${current.name} plan, one month`],
      ["Amount (EUR)", (amount / 100).toFixed(2)],
      ["Paid with", `${payment.brand} ending ${payment.last4}`],
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")
    downloadText(`${id}.csv`, text + "\r\n")
  }

  function openPlan() {
    plan = current.name
    choosing = true
  }

  function changePlan() {
    const next = PLANS.find((option) => option.name === plan)
    if (next) actions.changePlan(next.name, next.price, next.seats)
  }

  function openPayment() {
    form = { number: "", expiry: "", cvc: "" }
    errors = {}
    replacing = true
  }

  function luhn(digits: string) {
    let sum = 0
    for (let i = 0; i < digits.length; i++) {
      let digit = Number(digits[digits.length - 1 - i])
      if (i % 2) digit = digit * 2 > 9 ? digit * 2 - 9 : digit * 2
      sum += digit
    }
    return sum % 10 === 0
  }

  /** Validates the sample card, expiry and code. A real store hands these to its payment provider. */
  function submitPayment(event: SubmitEvent) {
    event.preventDefault()
    const digits = form.number.replace(/\D/g, "")
    const [mm, yy] = form.expiry.split("/").map((x) => Number(x))
    const next: Record<string, string> = {}
    if (digits.length < 13 || !luhn(digits)) next.number = "That card number isn't valid. Try 4242 4242 4242 4242."
    if (!mm || mm > 12 || !yy || new Date(2000 + yy, mm) < new Date()) next.expiry = "Enter a date in the future, like 08/29."
    if (!/^\d{3,4}$/.test(form.cvc)) next.cvc = "Three or four digits."
    errors = next
    if (Object.keys(next).length) return
    const brand = digits.startsWith("4") ? "Visa" : /^5[1-5]/.test(digits) ? "Mastercard" : digits.startsWith("3") ? "American Express" : "Card"
    actions.setAccount({ card: { brand, last4: digits.slice(-4), expiry: `${String(mm).padStart(2, "0")}/${String(yy).padStart(2, "0")}` } }, "Card replaced")
    replacing = false
  }
</script>

<Card>
  <CardHeader>
    <CardTitle>{current.name} plan</CardTitle>
    <CardDescription>{money(current.price)} a month · renews {date(current.renews)}</CardDescription>
    <CardAction><Button onclick={openPlan}>Change plan</Button></CardAction>
  </CardHeader>
  <CardContent class="grid gap-4 sm:grid-cols-3">
    {#each current.usage as usage (usage.label)}
      <Meter value={Math.min(usage.used, usage.limit)} max={usage.limit} aria-label={usage.label} class="flex flex-col gap-2">
        <span class="flex w-full justify-between gap-2 text-[12px]">
          <span class="font-medium">{usage.label}</span>
          <span class="text-muted-foreground tabular-nums">
            {usage.used}{usage.unit ? ` ${usage.unit}` : ""} of {usage.limit}{usage.unit ? ` ${usage.unit}` : ""}
          </span>
        </span>
        <MeterTrack><MeterIndicator /></MeterTrack>
      </Meter>
    {/each}
  </CardContent>
</Card>

<Card>
  <CardHeader>
    <CardTitle>Payment method</CardTitle>
    <CardDescription>The plan is charged to this card each month.</CardDescription>
    <CardAction><Button onclick={openPayment}>Replace card</Button></CardAction>
  </CardHeader>
  <CardContent>
    <div class="flex items-center gap-3 text-[13px]">
      <span class="grid size-10 place-items-center rounded-[10px] bg-muted"><CreditCard {...icon} /></span>
      <span class="flex flex-col gap-0.5">
        <span class="font-medium">{payment.brand} ending {payment.last4}</span>
        <span class="text-[12px] text-muted-foreground">Expires {payment.expiry}</span>
      </span>
    </div>
  </CardContent>
</Card>

<Card class="gap-3">
  <CardHeader>
    <CardTitle>Invoices</CardTitle>
    <CardDescription>Each one shows your VAT number, for your accountant.</CardDescription>
  </CardHeader>
  <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
    <Table aria-label="Invoices" class="w-full min-w-[480px]">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">Invoice</TableHead>
          <TableHead class="text-start">Date</TableHead>
          <TableHead class="text-start">Status</TableHead>
          <TableHead class="text-end">Amount</TableHead>
          <TableHead class="w-16 text-end"><span class="sr-only">Download</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each store.state.invoices as invoice (invoice.id)}
          <TableRow>
            <TableCell class="font-medium tabular-nums">{invoice.id}</TableCell>
            <TableCell class="text-muted-foreground">{date(invoice.date)}</TableCell>
            <TableCell><Badge variant={invoice.status === "paid" ? "secondary" : "outline"}>{invoice.status === "paid" ? "Paid" : "Due"}</Badge></TableCell>
            <TableCell class="text-end tabular-nums">{money(invoice.amount)}</TableCell>
            <TableCell class="text-end">
              <Button size="icon-sm" variant="ghost" aria-label={`Download ${invoice.id}`} onclick={() => download(invoice.id, invoice.date, invoice.amount)}><Download {...icon} /></Button>
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
</Card>

<Dialog open={choosing} onOpenChange={(open) => { choosing = open }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:500px]">
    <div class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Change plan</DialogTitle>
        <DialogDescription>The new price starts on your next bill. Nothing is charged today.</DialogDescription>
      </DialogHeader>
      <RadioGroup aria-label="Plan" value={plan} onValueChange={(value) => { if (typeof value === "string") plan = value }}
        class="flex flex-col gap-2">
        {#each PLANS as option (option.name)}
          {@const tooSmall = option.seats < seatsNeeded}
          <!-- svelte-ignore a11y_label_has_associated_control (Radio renders a native control inside the label) -->
          <label data-disabled={tooSmall ? "" : undefined}
            class="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
            <Radio value={option.name} disabled={tooSmall} class="mt-0.5" />
            <span class="flex flex-1 flex-col gap-0.5">
              <span class="font-medium">{option.name}</span>
              <span class="text-[12px] text-muted-foreground">{tooSmall ? `Your team of ${seatsNeeded} needs more seats.` : option.hint}</span>
            </span>
            <span class="font-medium tabular-nums">{money(option.price)}/mo</span>
          </label>
        {/each}
      </RadioGroup>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <DialogClose variant="primary" disabled={plan === current.name} data-agent-confirm={`Changes the store's plan to ${plan}`} onclick={changePlan}>
          Switch to {plan}
        </DialogClose>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>

{#snippet field(key: keyof typeof form, label: string, props: InputProps, className?: string)}
  <LabelledField {label} error={errors[key]} class={className}>
    <Input value={form[key]} onValueChange={(value) => {
      form[key] = value
      errors[key] = ""
    }} {...props} />
  </LabelledField>
{/snippet}

<Dialog open={replacing} onOpenChange={(open) => { replacing = open }}>
  <DialogBackdrop />
  <DialogContent initialFocus="[data-card-number]">
    <form onsubmit={submitPayment} novalidate class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Replace card</DialogTitle>
        <DialogDescription>The next bill goes to the new card.</DialogDescription>
      </DialogHeader>
      <div class="grid grid-cols-2 gap-3">
        {@render field("number", "Card number", { inputmode: "numeric", autocomplete: "cc-number", placeholder: "4242 4242 4242 4242", "data-card-number": "" }, "col-span-2")}
        {@render field("expiry", "Expires", { inputmode: "numeric", autocomplete: "cc-exp", placeholder: "MM/YY" })}
        {@render field("cvc", "Security code", { inputmode: "numeric", autocomplete: "cc-csc", placeholder: "123" })}
      </div>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit">Save card</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
