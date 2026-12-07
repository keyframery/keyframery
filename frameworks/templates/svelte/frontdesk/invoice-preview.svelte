<script lang="ts">
  import { ArrowLeft, Download, Printer } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"

  import { ErrorPage } from "./errors"
  import { date, decimal, money } from "./format"
  import { useLanguage } from "./i18n"
  import { addressLines, invoicePdf, invoiceSummary } from "./invoice-pdf"
  import { invoicePath } from "./invoice-paths"
  import { icon, WorkspaceMark } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { invoiceStatuses, summaryLabel, usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const language = useLanguage()
  const t = usePeopleT()
  let invoice = $derived(store.state.invoices.find((record) => record.id === id))
  let company = $derived(store.state.companies.find((record) => record.id === invoice?.companyId))
  let contact = $derived(store.state.contacts.find((record) => record.id === invoice?.contactId))
  let settings = $derived(store.state.settings)

  function download() {
    if (!invoice) return
    try {
      const bytes = invoicePdf(invoice, settings, company, contact)
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }))
      const link = document.createElement("a")
      link.href = url
      link.download = invoice.number + ".pdf"
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      toaster.error(t("Couldn't make the PDF"), { description: t("Use Print to save a PDF from your browser.") })
    }
  }
</script>

{#if invoice}
  <main data-invoice-print="" class="flow-root min-h-svh bg-muted/50">
    <header class="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-md">
      <div class="mx-auto flex h-14 max-w-[54rem] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <LinkButton variant="ghost" size="icon" aria-label={t("Back to invoice")} class="shrink-0" link={linkProps(router, invoicePath(invoice))}>
          <ArrowLeft {...icon} class="rtl:-scale-x-100" />
        </LinkButton>
        <h1 data-page-heading tabindex="-1" class="min-w-0 flex-1 truncate text-sm font-semibold outline-none">
          {t("Invoice preview")} <span class="hidden text-muted-foreground sm:inline">· <bdi>{invoice.number}</bdi></span>
        </h1>
        <Button aria-label={t("Download as PDF")} onclick={download}><Download {...icon} /><span class="max-sm:sr-only">{t("Download PDF")}</span></Button>
        <Button variant="primary" aria-label={t("Print")} onclick={() => window.print()}><Printer {...icon} /><span class="max-sm:sr-only">{t("Print")}</span></Button>
      </div>
    </header>

    <article data-invoice-paper="" aria-label={invoice.number} class="mx-auto my-4 max-w-[794px] bg-white p-4 text-[13px] leading-relaxed text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_5px_18px_rgb(0_0_0/0.10)] sm:my-8 sm:min-h-[960px] sm:p-12">
      <div class="flex items-start justify-between gap-3 border-b border-zinc-200 pb-5 sm:gap-8 sm:pb-7">
        <div class="min-w-0">
          <div data-invoice-brand="" class="flex items-center gap-2"><WorkspaceMark size="sm" /><span class="font-semibold">{settings.name}</span></div>
          <address class="mt-3 wrap-anywhere text-zinc-600 not-italic">
            <div><bdi>{settings.legalName}</bdi></div>
            {#each addressLines(settings.address) as line}<div><bdi>{line}</bdi></div>{/each}
            <div><bdi>{settings.email}</bdi></div>
          </address>
        </div>
        <div class="shrink-0 text-end">
          <h2 class="text-2xl leading-tight font-semibold tracking-tight sm:text-4xl">{t("Invoice")}</h2>
          <p class="mt-1 font-semibold"><bdi>{invoice.number}</bdi></p>
          <p class="mt-1 text-xs text-zinc-600">{t(invoiceStatuses[invoice.status])}</p>
        </div>
      </div>

      <div class="my-6 grid grid-cols-[minmax(0,1fr)_auto] gap-4 sm:my-8">
        <div class="min-w-0">
          <h3 class="text-xs font-semibold text-zinc-600">{t("Bill to")}</h3>
          <address class="mt-1.5 wrap-anywhere not-italic">
            <div class="font-semibold">{company?.name ?? t("Former client")}</div>
            {#if contact}<div>{contact.name}</div>{/if}
            {#each addressLines(company?.address) as line}<div class="text-zinc-600"><bdi>{line}</bdi></div>{/each}
            {#if contact}<div class="text-zinc-600"><bdi>{contact.email}</bdi></div>{/if}
          </address>
        </div>
        <dl class="grid content-start gap-2 text-end tabular-nums">
          <div>
            <dt class="text-xs text-zinc-600">{t("Issued")}</dt>
            <dd><bdi><time datetime={invoice.issuedAt}>{date(invoice.issuedAt, language())}</time></bdi></dd>
          </div>
          <div>
            <dt class="text-xs text-zinc-600">{t("Due")}</dt>
            <dd class="font-medium"><bdi><time datetime={invoice.dueAt}>{date(invoice.dueAt, language())}</time></bdi></dd>
          </div>
        </dl>
      </div>

      <table class="w-full border-collapse text-[12px] tabular-nums sm:text-[13px]">
        <caption class="sr-only">{t("Invoice line items")}</caption>
        <thead class="border-y border-zinc-200 bg-zinc-50">
          <tr>
            <th scope="col" class="py-2 ps-1.5 text-start sm:ps-3">{t("Description")}</th>
            <th scope="col" class="px-1.5 py-2 text-end sm:px-3">{t("Qty")}</th>
            <th scope="col" class="px-1.5 py-2 text-end sm:px-3">{t("Rate")}</th>
            <th scope="col" class="py-2 pe-1.5 text-end sm:pe-3">{t("Amount")}</th>
          </tr>
        </thead>
        <tbody>
          {#each invoice.lineItems as line (line.id)}
            <tr class="border-b border-zinc-200 align-top">
              <td class="py-2.5 ps-1.5 wrap-anywhere sm:ps-3">
                <span class="block font-semibold">{line.name}</span>
                {#if line.description}<span class="text-xs text-zinc-600">{line.description}</span>{/if}
              </td>
              <td class="px-1.5 py-2.5 text-end sm:px-3">{decimal(line.quantity, language())}</td>
              <td class="px-1.5 py-2.5 text-end sm:px-3"><bdi>{money(line.price, language())}</bdi></td>
              <td class="py-2.5 pe-1.5 text-end font-medium sm:pe-3"><bdi>{money(Math.round(line.price * line.quantity), language())}</bdi></td>
            </tr>
          {/each}
        </tbody>
      </table>

      <dl class="mt-4 ms-auto grid max-w-64 gap-1.5 tabular-nums">
        {#each invoiceSummary(invoice) as { id: totalId, value } (totalId)}
          <div class="flex justify-between gap-3 px-1.5 last:mt-1 last:border-t last:border-zinc-200 last:pt-2 last:font-semibold sm:px-3">
            <dt>{summaryLabel(t, totalId, invoice.taxRate, language())}</dt><dd><bdi dir="ltr">{money(value, language())}</bdi></dd>
          </div>
        {/each}
      </dl>
      {#if invoice.notes}
        <section class="mt-7 border-t border-zinc-200 pt-3">
          <h3 class="text-xs font-semibold text-zinc-600">{t("Notes")}</h3>
          <p dir="auto" class="mt-1 whitespace-pre-wrap wrap-anywhere text-zinc-700">{invoice.notes}</p>
        </section>
      {/if}
    </article>
  </main>
{:else}
  <ErrorPage code="404" standalone />
{/if}

<style>
  @media print {
    @page frontdesk-invoice { size: A4; margin: 14mm; }
    :global(html:has([data-invoice-paper])),
    :global(body:has([data-invoice-paper])) { page: frontdesk-invoice; background: white !important; }
    :global(body:has([data-invoice-paper]) *:not(:has([data-invoice-paper])):not([data-invoice-paper]):not([data-invoice-paper] *)) { display: none !important; }
    :global([data-frontdesk]:has([data-invoice-paper])),
    [data-invoice-print], [data-invoice-paper] {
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
</style>
