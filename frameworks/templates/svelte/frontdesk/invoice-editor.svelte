<script lang="ts">
  import { Plus, Trash2 } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle, type CardTitleProps } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import CrmDatePicker from "./crm-date-picker.svelte"
  import { DAY, invoiceTotals, iso, NOW } from "./data"
  import { ErrorPage } from "./errors"
  import { asciiDigits } from "./crm-values"
  import { count, localeForLanguage, money } from "./format"
  import { useLanguage } from "./i18n"
  import { invoicePath, invoicesPath } from "./invoice-paths"
  import InvoiceTotals from "./invoice-totals.svelte"
  import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { id }: { id?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = usePeopleT()
  let invoice = $derived(id ? store.state.invoices.find((record) => record.id === id) : undefined)
  const initialInvoice = untrack(() => invoice)
  const issued = (initialInvoice?.issuedAt ?? iso(NOW)).slice(0, 10)

  /* A number field holds the stored number until it is edited, so it shows in the reader's digits. */
  type NumericField = number | string
  type InvoiceLineInput = { id: string; name: string; description: string; quantity: NumericField; price: NumericField }
  const newLine = (id: string): InvoiceLineInput => ({ id, name: "", description: "", quantity: 1, price: "" })
  const decimal = (text: NumericField) => {
    if (typeof text === "number") return text
    const value = asciiDigits(text).trim().replace(/[٫,]/g, ".")
    return /^\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN
  }
  const cents = (value: NumericField) => Math.round(decimal(value) * 100)
  const formatInput = (digits = 0) => new Intl.NumberFormat(localeForLanguage(language()), {
    useGrouping: false, minimumFractionDigits: digits, maximumFractionDigits: digits || 20,
  }).format
  const displayNumber = (value: NumericField, format: Intl.NumberFormat["format"]) => typeof value === "number" ? format(value) : value
  let wholeInput = $derived(formatInput())
  let priceInput = $derived(formatInput(2))

  let companyId = $state(initialInvoice?.companyId ?? "")
  let contactId = $state(initialInvoice?.contactId ?? "")
  let dueAt = $state<string | null>((initialInvoice?.dueAt ?? iso(NOW + 14 * DAY)).slice(0, 10))
  let lines = $state<InvoiceLineInput[]>(initialInvoice?.lineItems.map((line) => ({
    ...line, price: line.price / 100, description: line.description ?? "",
  })) ?? [newLine("invoice-line-new")])
  let taxRate = $state<NumericField>(initialInvoice?.taxRate ?? 0)
  let discount = $state<NumericField>(initialInvoice ? initialInvoice.discount / 100 : 0)
  let notes = $state(initialInvoice?.notes ?? "")
  let errors = $state<Record<string, string>>({})
  let saveError = $state("")
  let back = $derived(id ? invoicePath({ id }) : invoicesPath)

  let contacts = $derived(store.state.contacts.filter((contact) => contact.companyId === companyId))
  let company = $derived(store.state.companies.find((record) => record.id === companyId))
  let lineItems = $derived(lines.map((line) => ({
    id: line.id, name: line.name.trim(), description: line.description.trim() || undefined,
    quantity: decimal(line.quantity), price: cents(line.price),
  })))
  let tax = $derived(decimal(taxRate || "0"))
  let discountCents = $derived(cents(discount || "0"))
  let previewLines = $derived(lineItems.map((line) => ({
    ...line, quantity: line.quantity > 0 && line.quantity <= 10000 ? line.quantity : 0,
    price: line.price >= 0 && line.price <= 100_000_000 ? line.price : 0,
  })))
  let subtotal = $derived(invoiceTotals(previewLines, 0, 0).subtotal)
  let previewTax = $derived(tax >= 0 && tax <= 100 ? tax : 0)
  let previewDiscount = $derived(discountCents >= 0 && discountCents <= subtotal ? discountCents : 0)
  let amount = $derived({ ...invoiceTotals(previewLines, previewTax, previewDiscount), taxRate: previewTax, discount: previewDiscount })

  function save(event: SubmitEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!company) next.company = t("Choose a company.")
    if (!dueAt || !Number.isFinite(Date.parse(dueAt)) || dueAt < issued) next.due = t("Choose a date on or after the issue date.")
    if (!(tax >= 0 && tax <= 100)) next.tax = t("Enter a tax rate from 0 to 100.")
    if (!(discountCents >= 0 && discountCents <= subtotal)) next.discount = t("Enter a discount between zero and the subtotal.")
    for (const line of lineItems) {
      if (!line.name) next[line.id + "-name"] = t("Enter a description.")
      if (!(line.quantity > 0 && line.quantity <= 10000)) next[line.id + "-quantity"] = t("Enter a quantity from 0.01 to 10,000.")
      if (!(line.price >= 0 && line.price <= 100_000_000)) next[line.id + "-price"] = t("Enter a price from $0 to $1,000,000.")
    }
    errors = next
    saveError = ""
    if (!company || !dueAt || Object.keys(next).length) return
    const draft = {
      companyId: company.id, contactId: contacts.some((contact) => contact.id === contactId) ? contactId : undefined,
      dueAt: iso(Date.parse(dueAt)), lineItems, taxRate: tax, discount: discountCents, notes: notes.trim(),
    }
    try {
      const saved = invoice
        ? store.actions.updateInvoice(invoice.id, draft)
        : store.actions.createInvoice({ ...draft, issuedAt: iso(NOW), currency: "USD" })
      router.navigate(invoicePath(saved))
    } catch (cause) {
      saveError = cause instanceof Error ? cause.message : t("The invoice could not be saved.")
    }
  }
</script>

{#snippet description()}<bdi>{invoice?.number ?? t("Prepare a bill before sending it to a client.")}</bdi>{/snippet}
{#snippet heading({ props, children, state }: Parameters<NonNullable<CardTitleProps["render"]>>[0])}
  <h2 {...props}>{@render children?.(state)}</h2>
{/snippet}
{#snippet taxLabel()}<bdi>{t("Tax rate (%)")}</bdi>{/snippet}

{#if id && !invoice}
  <ErrorPage code="404" />
{:else if invoice?.status === "paid" || invoice?.status === "void"}
  <div class={pageStack}>
    <PageHeader title={t("Edit invoice")} {description} back={{ to: back, label: t("Back to invoice") }} />
    <p class="max-w-2xl text-sm text-muted-foreground">
      {t("Paid and void invoices can’t be changed. Void an unpaid invoice to cancel it, or duplicate this one to start a new draft.")}
    </p>
    <LinkButton class="self-start" link={linkProps(router, back)}>{t("Back to invoice")}</LinkButton>
  </div>
{:else}
  <form novalidate class={pageStack} onsubmit={save}>
    <PageHeader title={t(invoice ? "Edit invoice" : "Create invoice")} {description}
      back={{ to: back, label: invoice ? t("Back to invoice") : t("Back to invoices") }} />
    <div class="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div class="grid min-w-0 gap-[var(--fd-gap)]">
        <Card class="gap-4">
          <CardHeader><CardTitle render={heading}>{t("Client and payment terms")}</CardTitle></CardHeader>
          <CardContent class="grid gap-4 sm:grid-cols-2">
            <LabelledField label={t("Company")} error={errors.company}>
              <Choice label={t("Company")} value={companyId || null} onChange={(value) => { companyId = value; contactId = "" }}
                placeholder={t("Choose a company")} options={store.state.companies.map((record) => ({ value: record.id, label: record.name }))} />
            </LabelledField>
            <LabelledField label={t("Billing contact")}>
              <Choice label={t("Billing contact")} value={contactId} onChange={(value) => { contactId = value }} disabled={!company || !contacts.length} options={[
                { value: "", label: t("No contact selected") },
                ...contacts.map((contact) => ({ value: contact.id, label: contact.name })),
              ]} />
            </LabelledField>
            <LabelledField label={t("Due date")} error={errors.due}>
              <CrmDatePicker label={t("Due date")} value={dueAt} min={issued} onChange={(value) => { dueAt = value }} />
            </LabelledField>
          </CardContent>
        </Card>

        <Card class="gap-0">
          <CardHeader class="pb-4"><CardTitle render={heading}>{t("Line items")}</CardTitle></CardHeader>
          <CardContent class="grid gap-4">
            {#each lines as line, index (line.id)}
              <fieldset class="min-w-0 border-t pt-3">
                <legend class="pe-2 text-xs font-medium text-muted-foreground">{t("Item {n}", { n: count(index + 1, language()) })}</legend>
                <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 md:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem_auto]">
                  <LabelledField label={t("Item name")} error={errors[line.id + "-name"]} class="max-md:col-span-full">
                    <Input value={line.name} maxlength={120} placeholder={t("e.g. Growth subscription")} oninput={(event) => { line.name = event.currentTarget.value }} />
                  </LabelledField>
                  <LabelledField label={t("Quantity")} error={errors[line.id + "-quantity"]}>
                    <Input dir="ltr" inputmode="decimal" value={displayNumber(line.quantity, wholeInput)} oninput={(event) => { line.quantity = event.currentTarget.value }} />
                  </LabelledField>
                  <LabelledField label={t("Unit price (USD)")} error={errors[line.id + "-price"]}>
                    <Input dir="ltr" inputmode="decimal" placeholder={priceInput(0)} value={displayNumber(line.price, priceInput)} oninput={(event) => { line.price = event.currentTarget.value }} />
                  </LabelledField>
                  <Button type="button" variant="ghost" size="icon" class="mt-6" aria-label={t("Remove item {n}", { n: count(index + 1, language()) })}
                    disabled={lines.length === 1} onclick={() => { lines = lines.filter((entry) => entry.id !== line.id) }}><Trash2 {...icon} /></Button>
                  <LabelledField label={t("Item details")} class="col-span-full">
                    <Input value={line.description} maxlength={260} placeholder={t("Optional details for the client")} oninput={(event) => { line.description = event.currentTarget.value }} />
                  </LabelledField>
                </div>
              </fieldset>
            {/each}
            <Button type="button" class="justify-self-start" onclick={() => { lines.push(newLine("invoice-line-" + crypto.randomUUID())) }}>
              <Plus {...icon} />{t("Add line item")}
            </Button>
          </CardContent>
        </Card>

        <Card class="gap-4">
          <CardHeader><CardTitle render={heading}>{t("Notes")}</CardTitle></CardHeader>
          <CardContent>
            <LabelledField label={t("Message for the client")}>
              <Textarea value={notes} maxlength={2000} placeholder={t("Optional message on the invoice")} oninput={(event) => { notes = event.currentTarget.value }} />
            </LabelledField>
          </CardContent>
        </Card>
      </div>

      <Card class="min-w-0 gap-4 xl:sticky xl:top-4">
        <CardHeader><CardTitle render={heading}>{t("Invoice totals")}</CardTitle></CardHeader>
        <CardContent class="grid gap-4">
          <div class="grid grid-cols-2 gap-3">
            <LabelledField label={t("Discount (USD)")} error={errors.discount}>
              <Input inputmode="decimal" dir="ltr" value={displayNumber(discount, initialInvoice ? priceInput : wholeInput)} oninput={(event) => { discount = event.currentTarget.value }} />
            </LabelledField>
            <LabelledField label={taxLabel} error={errors.tax}>
              <Input inputmode="decimal" dir="ltr" value={displayNumber(taxRate, wholeInput)} oninput={(event) => { taxRate = event.currentTarget.value }} />
            </LabelledField>
          </div>
          <div class="border-t pt-4"><InvoiceTotals invoice={amount} /></div>
          <div class="flex flex-wrap justify-end gap-2">
            <LinkButton link={linkProps(router, back)}>{t("Cancel")}</LinkButton>
            <Button type="submit" variant="primary"
              data-agent-confirm={invoice && invoice.status !== "draft" ? "Changes issued invoice " + invoice.number + " to " + money(amount.total, language()) : undefined}>
              {invoice ? t("Save changes") : t("Create draft")}
            </Button>
          </div>
          {#if Object.keys(errors).length > 0}<p role="alert" class="text-xs text-destructive">{t("Review the highlighted fields before saving.")}</p>{/if}
          {#if saveError}<p role="alert" class="text-xs text-destructive">{saveError}</p>{/if}
        </CardContent>
      </Card>
    </div>
  </form>
{/if}
