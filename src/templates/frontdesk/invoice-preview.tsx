"use client"

import { ArrowLeft, Download, Printer } from "lucide-react"

import { Button } from "@/components/ui/button"

import { ErrorPage } from "./errors"
import { date, decimal, money } from "./format"
import { addressLines, invoicePdf, invoiceSummary } from "./invoice-pdf"
import { icon, WorkspaceMark } from "./kit"
import { invoiceStatuses, summaryLabel, usePeopleT } from "./people-strings"
import { linkProps, useRouter } from "./router"
import { toaster, useStore } from "./store"
import { useLanguage } from "./i18n"

const printStyles = `
@page { size: A4; margin: 14mm; }

@media print {
  html, body { background: white !important; }
  body *:not(:has([data-invoice-paper])):not([data-invoice-paper]):not([data-invoice-paper] *) { display: none !important; }
  [data-frontdesk], [data-invoice-print], [data-invoice-paper] {
    color: #18181b !important;
    background: white !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }
  [data-invoice-paper] { max-width: none !important; }
  [data-invoice-brand] { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  [data-invoice-paper] tr, [data-invoice-paper] dl { break-inside: avoid; }
  [data-invoice-paper] thead { display: table-header-group; }
}
`

export function InvoicePreviewPage({ id }: { id: string }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const invoice = state.invoices.find((record) => record.id === id)
  if (!invoice) return <ErrorPage code="404" standalone />
  const company = state.companies.find((record) => record.id === invoice.companyId)
  const contact = state.contacts.find((record) => record.id === invoice.contactId)
  const { settings } = state
  const back = `/billing/invoices/${id}`

  const download = () => {
    try {
      const bytes = invoicePdf(invoice, settings, company, contact)
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }))
      const link = document.createElement("a")
      link.href = url
      link.download = `${invoice.number}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toaster.error(t("Couldn't make the PDF"), { description: t("Use Print to save a PDF from your browser.") })
    }
  }

  return (
    <main data-invoice-print="" className="flow-root min-h-svh bg-muted/50">
      <style media="print">{printStyles}</style>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[54rem] items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <Button variant="ghost" size="icon" aria-label={t("Back to invoice")} className="shrink-0" render={<a {...linkProps(router, back)} />}>
            <ArrowLeft {...icon} className="rtl:-scale-x-100" />
          </Button>
          <h1 data-page-heading tabIndex={-1} className="min-w-0 flex-1 truncate text-sm font-semibold outline-none">
            {t("Invoice preview")} <span className="hidden text-muted-foreground sm:inline">· <bdi>{invoice.number}</bdi></span>
          </h1>
          <Button aria-label={t("Download as PDF")} onClick={download}><Download {...icon} /><span className="max-sm:sr-only">{t("Download PDF")}</span></Button>
          <Button variant="primary" aria-label={t("Print")} onClick={() => window.print()}><Printer {...icon} /><span className="max-sm:sr-only">{t("Print")}</span></Button>
        </div>
      </header>

      <article data-invoice-paper="" aria-label={invoice.number} className="mx-auto my-4 max-w-[794px] bg-white p-4 text-[13px] leading-relaxed text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_5px_18px_rgb(0_0_0/0.10)] sm:my-8 sm:min-h-[960px] sm:p-12">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 pb-5 sm:gap-8 sm:pb-7">
          <div className="min-w-0">
            <div data-invoice-brand="" className="flex items-center gap-2"><WorkspaceMark size="sm" /><span className="font-semibold">{settings.name}</span></div>
            <address className="mt-3 wrap-anywhere text-zinc-600 not-italic">
              <div><bdi>{settings.legalName}</bdi></div>
              {addressLines(settings.address).map((line, index) => <div key={index}><bdi>{line}</bdi></div>)}
              <div><bdi>{settings.email}</bdi></div>
            </address>
          </div>
          <div className="shrink-0 text-end">
            <h2 className="text-2xl leading-tight font-semibold tracking-tight sm:text-4xl">{t("Invoice")}</h2>
            <p className="mt-1 font-semibold"><bdi>{invoice.number}</bdi></p>
            <p className="mt-1 text-xs text-zinc-600">{t(invoiceStatuses[invoice.status])}</p>
          </div>
        </div>

        <div className="my-6 grid grid-cols-[minmax(0,1fr)_auto] gap-4 sm:my-8">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-zinc-600">{t("Bill to")}</h3>
            <address className="mt-1.5 wrap-anywhere not-italic">
              <div className="font-semibold">{company?.name ?? t("Former client")}</div>
              {contact && <div>{contact.name}</div>}
              {addressLines(company?.address).map((line, index) => <div className="text-zinc-600" key={index}><bdi>{line}</bdi></div>)}
              {contact && <div className="text-zinc-600"><bdi>{contact.email}</bdi></div>}
            </address>
          </div>
          <dl className="grid content-start gap-2 text-end tabular-nums">
            <div>
              <dt className="text-xs text-zinc-600">{t("Issued")}</dt>
              <dd><bdi><time dateTime={invoice.issuedAt}>{date(invoice.issuedAt, readerLanguage)}</time></bdi></dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-600">{t("Due")}</dt>
              <dd className="font-medium"><bdi><time dateTime={invoice.dueAt}>{date(invoice.dueAt, readerLanguage)}</time></bdi></dd>
            </div>
          </dl>
        </div>

        <table className="w-full border-collapse text-[12px] tabular-nums sm:text-[13px]">
          <caption className="sr-only">{t("Invoice line items")}</caption>
          <thead className="border-y border-zinc-200 bg-zinc-50">
            <tr>
              <th scope="col" className="py-2 ps-1.5 text-start sm:ps-3">{t("Description")}</th>
              <th scope="col" className="px-1.5 py-2 text-end sm:px-3">{t("Qty")}</th>
              <th scope="col" className="px-1.5 py-2 text-end sm:px-3">{t("Rate")}</th>
              <th scope="col" className="py-2 pe-1.5 text-end sm:pe-3">{t("Amount")}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((line) => (
              <tr key={line.id} className="border-b border-zinc-200 align-top">
                <td className="py-2.5 ps-1.5 wrap-anywhere sm:ps-3">
                  <span className="block font-semibold">{line.name}</span>
                  {line.description && <span className="text-xs text-zinc-600">{line.description}</span>}
                </td>
                <td className="px-1.5 py-2.5 text-end sm:px-3">{decimal(line.quantity, readerLanguage)}</td>
                <td className="px-1.5 py-2.5 text-end sm:px-3"><bdi>{money(line.price, readerLanguage)}</bdi></td>
                <td className="py-2.5 pe-1.5 text-end font-medium sm:pe-3"><bdi>{money(Math.round(line.price * line.quantity), readerLanguage)}</bdi></td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ms-auto grid max-w-64 gap-1.5 tabular-nums">
          {invoiceSummary(invoice).map(({ id, value }) => (
            <div className="flex justify-between gap-3 px-1.5 last:mt-1 last:border-t last:border-zinc-200 last:pt-2 last:font-semibold sm:px-3" key={id}>
              <dt>{summaryLabel(t, id, invoice.taxRate, readerLanguage)}</dt><dd><bdi dir="ltr">{money(value, readerLanguage)}</bdi></dd>
            </div>
          ))}
        </dl>
        {invoice.notes && (
          <section className="mt-7 border-t border-zinc-200 pt-3">
            <h3 className="text-xs font-semibold text-zinc-600">{t("Notes")}</h3>
            <p dir="auto" className="mt-1 whitespace-pre-wrap wrap-anywhere text-zinc-700">{invoice.notes}</p>
          </section>
        )}
      </article>
    </main>
  )
}
