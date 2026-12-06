"use client"

import { Plus, Trash2 } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { asciiDigits } from "./crm-values"
import { DAY, invoiceTotals, iso, NOW, type Invoice } from "./data"
import { FrontdeskDatePicker } from "./date-picker"
import { ErrorPage } from "./errors"
import { count, localeForLanguage, money } from "./format"
import { invoiceSummary } from "./invoice-pdf"
import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
import { summaryLabel, usePeopleT } from "./people-strings"
import { linkProps, useRouter } from "./router"
import { useStore } from "./store"
import { useLanguage } from "./i18n"

const listPath = "/billing/invoices"
type NumericField = number | string
type InvoiceLineInput = { id: string; name: string; description: string; quantity: NumericField; price: NumericField }
const newLine = (id: string): InvoiceLineInput => ({ id, name: "", description: "", quantity: 1, price: "" })
const decimal = (text: NumericField) => {
  if (typeof text === "number") return text
  const value = asciiDigits(text).trim().replace(/[٫,]/g, ".")
  return /^\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN
}
const cents = (value: NumericField) => Math.round(decimal(value) * 100)

export function InvoiceTotals({ invoice }: { invoice: Pick<Invoice, "subtotal" | "discount" | "taxRate" | "tax" | "total"> }) {
  const readerLanguage = useLanguage()
  const t = usePeopleT()
  const amounts = invoiceSummary(invoice)
  return (
    <dl className="grid gap-2.5 tabular-nums">
      {amounts.map(({ id, value }, index) => (
        <div key={id} className={index === amounts.length - 1 ? "mt-1 flex justify-between gap-3 border-t pt-3 font-semibold" : "flex justify-between gap-3"}>
          <dt className={index === amounts.length - 1 ? undefined : "text-muted-foreground"}><bdi>{summaryLabel(t, id, invoice.taxRate, readerLanguage)}</bdi></dt>
          <dd><bdi dir="ltr">{money(value, readerLanguage)}</bdi></dd>
        </div>
      ))}
    </dl>
  )
}

export function InvoiceEditorPage({ id }: { id?: string }) {
  const { state } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const invoice = id ? state.invoices.find((record) => record.id === id) : undefined
  if (id && !invoice) return <ErrorPage code="404" />
  if (invoice?.status === "paid" || invoice?.status === "void") {
    return (
      <div className={pageStack}>
        <PageHeader title={t("Edit invoice")} description={<bdi>{invoice.number}</bdi>} back={{ to: `${listPath}/${id}`, label: t("Back to invoice") }} />
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t("Paid and void invoices can’t be changed. Void an unpaid invoice to cancel it, or duplicate this one to start a new draft.")}
        </p>
        <Button className="self-start" render={<a {...linkProps(router, `${listPath}/${id}`)} />}>{t("Back to invoice")}</Button>
      </div>
    )
  }
  return <InvoiceEditor invoice={invoice} />
}

function InvoiceEditor({ invoice }: { invoice?: Invoice }) {
  const readerLanguage = useLanguage()
  const { state, actions } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const [companyId, setCompany] = React.useState(invoice?.companyId ?? "")
  const [contactId, setContact] = React.useState(invoice?.contactId ?? "")
  const [dueAt, setDue] = React.useState<string | null>((invoice?.dueAt ?? iso(NOW + 14 * DAY)).slice(0, 10))
  const formatInput = (digits = 0) => new Intl.NumberFormat(localeForLanguage(readerLanguage), {
    useGrouping: false, minimumFractionDigits: digits, maximumFractionDigits: digits || 20,
  }).format
  const displayNumber = (value: NumericField, format: Intl.NumberFormat["format"]) => typeof value === "number" ? format(value) : value
  const wholeInput = formatInput()
  const priceInput = formatInput(2)
  const [lines, setLines] = React.useState<InvoiceLineInput[]>(() => invoice?.lineItems.map((line) => ({
    ...line, price: line.price / 100, description: line.description ?? "",
  })) ?? [newLine("invoice-line-new")])
  const [taxRate, setTax] = React.useState<NumericField>(invoice?.taxRate ?? 0)
  const [discount, setDiscount] = React.useState<NumericField>(invoice ? invoice.discount / 100 : 0)
  const [notes, setNotes] = React.useState(invoice?.notes ?? "")
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saveError, setSaveError] = React.useState("")
  const issued = (invoice?.issuedAt ?? iso(NOW)).slice(0, 10)

  const contacts = state.contacts.filter((contact) => contact.companyId === companyId)
  const company = state.companies.find((record) => record.id === companyId)
  const lineItems = lines.map((line) => ({
    id: line.id, name: line.name.trim(), description: line.description.trim() || undefined,
    quantity: decimal(line.quantity), price: cents(line.price),
  }))
  const tax = decimal(taxRate || "0")
  const discountCents = cents(discount || "0")
  const previewLines = lineItems.map((line) => ({
    ...line, quantity: line.quantity > 0 && line.quantity <= 10000 ? line.quantity : 0,
    price: line.price >= 0 && line.price <= 100_000_000 ? line.price : 0,
  }))
  const subtotal = invoiceTotals(previewLines, 0, 0).subtotal
  const amount = {
    ...invoiceTotals(previewLines, tax >= 0 && tax <= 100 ? tax : 0, discountCents >= 0 && discountCents <= subtotal ? discountCents : 0),
    taxRate: tax >= 0 && tax <= 100 ? tax : 0,
    discount: discountCents >= 0 && discountCents <= subtotal ? discountCents : 0,
  }

  const back = invoice ? `${listPath}/${invoice.id}` : listPath

  const setLine = (id: string, patch: Partial<(typeof lines)[number]>) => {
    setLines((previous) => previous.map((line) => line.id === id ? { ...line, ...patch } : line))
  }

  const save = (event: React.FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!company) next.company = t("Choose a company.")
    if (!dueAt || !Number.isFinite(Date.parse(dueAt)) || dueAt < issued) next.due = t("Choose a date on or after the issue date.")
    if (!(tax >= 0 && tax <= 100)) next.tax = t("Enter a tax rate from 0 to 100.")
    if (!(discountCents >= 0 && discountCents <= subtotal)) next.discount = t("Enter a discount between zero and the subtotal.")
    for (const line of lineItems) {
      if (!line.name) next[`${line.id}-name`] = t("Enter a description.")
      if (!(line.quantity > 0 && line.quantity <= 10000)) next[`${line.id}-quantity`] = t("Enter a quantity from 0.01 to 10,000.")
      if (!(line.price >= 0 && line.price <= 100_000_000)) next[`${line.id}-price`] = t("Enter a price from $0 to $1,000,000.")
    }
    setErrors(next)
    setSaveError("")
    if (!company || !dueAt || Object.keys(next).length) return
    const draft = {
      companyId: company.id, contactId: contacts.some((contact) => contact.id === contactId) ? contactId : undefined,
      dueAt: iso(Date.parse(dueAt)), lineItems, taxRate: tax, discount: discountCents, notes: notes.trim(),
    }
    try {
      const saved = invoice
        ? actions.updateInvoice(invoice.id, draft)
        : actions.createInvoice({ ...draft, issuedAt: iso(NOW), currency: "USD" })
      router.navigate(`${listPath}/${saved.id}`)
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : t("The invoice could not be saved."))
    }
  }

  return (
    <form noValidate className={pageStack} onSubmit={save}>
      <PageHeader
        title={t(invoice ? "Edit invoice" : "Create invoice")}
        description={<bdi>{invoice?.number ?? t("Prepare a bill before sending it to a client.")}</bdi>}
        back={{ to: back, label: invoice ? t("Back to invoice") : t("Back to invoices") }}
      />
      <div className="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-w-0 gap-[var(--fd-gap)]">
          <Card className="gap-4">
            <CardHeader><CardTitle render={<h2 />}>{t("Client and payment terms")}</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Company")} error={errors.company}>
                <Choice label={t("Company")} value={companyId || null} onChange={(value) => { setCompany(value); setContact("") }} placeholder={t("Choose a company")} options={state.companies.map((record) => ({ value: record.id, label: record.name }))} />
              </LabelledField>
              <LabelledField label={t("Billing contact")}>
                <Choice label={t("Billing contact")} value={contactId} onChange={setContact} disabled={!company || !contacts.length} options={[
                  { value: "", label: t("No contact selected") },
                  ...contacts.map((contact) => ({ value: contact.id, label: contact.name })),
                ]} />
              </LabelledField>
              <LabelledField label={t("Due date")} error={errors.due}>
                <FrontdeskDatePicker label={t("Due date")} value={dueAt} min={issued} onChange={setDue} />
              </LabelledField>
            </CardContent>
          </Card>

          <Card className="gap-0">
            <CardHeader className="pb-4"><CardTitle render={<h2 />}>{t("Line items")}</CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              {lines.map((line, index) => (
                <fieldset key={line.id} className="min-w-0 border-t pt-3">
                  <legend className="pe-2 text-xs font-medium text-muted-foreground">{t("Item {n}", { n: count(index + 1, readerLanguage) })}</legend>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 md:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem_auto]">
                    <LabelledField label={t("Item name")} error={errors[`${line.id}-name`]} className="max-md:col-span-full">
                      <Input value={line.name} maxLength={120} placeholder={t("e.g. Growth subscription")} onChange={(event) => setLine(line.id, { name: event.target.value })} />
                    </LabelledField>
                    <LabelledField label={t("Quantity")} error={errors[`${line.id}-quantity`]}>
                      <Input dir="ltr" inputMode="decimal" value={displayNumber(line.quantity, wholeInput)} onChange={(event) => setLine(line.id, { quantity: event.target.value })} />
                    </LabelledField>
                    <LabelledField label={t("Unit price (USD)")} error={errors[`${line.id}-price`]}>
                      <Input dir="ltr" inputMode="decimal" placeholder={t("0.00")} value={displayNumber(line.price, priceInput)} onChange={(event) => setLine(line.id, { price: event.target.value })} />
                    </LabelledField>
                    <Button type="button" variant="ghost" size="icon" className="mt-6" aria-label={t("Remove item {n}", { n: count(index + 1, readerLanguage) })} disabled={lines.length === 1} onClick={() => setLines((previous) => previous.filter((entry) => entry.id !== line.id))}>
                      <Trash2 {...icon} />
                    </Button>
                    <LabelledField label={t("Item details")} className="col-span-full">
                      <Input value={line.description} maxLength={260} placeholder={t("Optional details for the client")} onChange={(event) => setLine(line.id, { description: event.target.value })} />
                    </LabelledField>
                  </div>
                </fieldset>
              ))}
              <Button type="button" className="justify-self-start" onClick={() => setLines((previous) => [...previous, newLine(`invoice-line-${crypto.randomUUID()}`)])}>
                <Plus {...icon} />{t("Add line item")}
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader><CardTitle render={<h2 />}>{t("Notes")}</CardTitle></CardHeader>
            <CardContent>
              <LabelledField label={t("Message for the client")}>
                <Textarea value={notes} maxLength={2000} placeholder={t("Optional message on the invoice")} onChange={(event) => setNotes(event.target.value)} />
              </LabelledField>
            </CardContent>
          </Card>
        </div>

        <Card className="min-w-0 gap-4 xl:sticky xl:top-4">
          <CardHeader><CardTitle render={<h2 />}>{t("Invoice totals")}</CardTitle></CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <LabelledField label={t("Discount (USD)")} error={errors.discount}>
                <Input inputMode="decimal" dir="ltr" value={displayNumber(discount, invoice ? priceInput : wholeInput)} onChange={(event) => setDiscount(event.target.value)} />
              </LabelledField>
              <LabelledField label={<bdi>{t("Tax rate (%)")}</bdi>} error={errors.tax}>
                <Input inputMode="decimal" dir="ltr" value={displayNumber(taxRate, wholeInput)} onChange={(event) => setTax(event.target.value)} />
              </LabelledField>
            </div>
            <div className="border-t pt-4"><InvoiceTotals invoice={amount} /></div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button render={<a {...linkProps(router, back)} />}>{t("Cancel")}</Button>
              <Button type="submit" variant="primary" data-agent-confirm={invoice && invoice.status !== "draft" ? `Changes issued invoice ${invoice.number} to ${money(amount.total, readerLanguage)}` : undefined}>
                {invoice ? t("Save changes") : t("Create draft")}
              </Button>
            </div>
            {Object.keys(errors).length > 0 && <p role="alert" className="text-xs text-destructive">{t("Review the highlighted fields before saving.")}</p>}
            {saveError && <p role="alert" className="text-xs text-destructive">{saveError}</p>}
          </CardContent>
        </Card>
      </div>
    </form>
  )
}
