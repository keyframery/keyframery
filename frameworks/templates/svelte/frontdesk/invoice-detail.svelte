<script lang="ts">
  import { Ban, Check, Copy, FileText, Mail, MoreHorizontal, Trash2 } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle, type CardTitleProps } from "$lib/components/keyframery/card"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Invoice } from "./data"
  import { ErrorPage } from "./errors"
  import { date, decimal, money } from "./format"
  import { addressLines } from "./invoice-pdf"
  import { invoicePath, invoicesPath, isOutstanding } from "./invoice-paths"
  import InvoiceStatus from "./invoice-status.svelte"
  import InvoiceTotals from "./invoice-totals.svelte"
  import { icon, InlineLink, LabelledField, pageStack, PageHeader } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, toaster, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()

  let dialog = $state<"send" | "pay" | "void" | "delete" | null>(null)
  let email = $state("")
  let error = $state<string | null>(null)
  let deletingInvoice = $state.raw<Invoice>()
  let invoice = $derived(store.state.invoices.find((record) => record.id === id) ?? deletingInvoice)
  let company = $derived(store.state.companies.find((record) => record.id === invoice?.companyId))
  let contact = $derived(store.state.contacts.find((record) => record.id === invoice?.contactId))
  let writable = $derived(can(store.state, "billing:write"))
  let editable = $derived(writable && invoice?.status !== "void" && invoice?.status !== "paid")
  let recordPayment = $derived(dialog === "pay")
  let language = $derived(store.state.appearance.language)
  let to = $derived(invoicePath({ id }))

  function openSend() {
    email = invoice?.sentTo ?? contact?.email ?? ""
    error = null
    dialog = "send"
  }

  function send(event: SubmitEvent) {
    event.preventDefault()
    if (!invoice) return
    try {
      store.actions.sendInvoice(invoice.id, email)
      dialog = null
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The invoice could not be sent.")
    }
  }

  function confirmStatus() {
    if (!invoice) return
    try {
      if (recordPayment) store.actions.markInvoicePaid(invoice.id)
      else store.actions.voidInvoice(invoice.id)
      dialog = null
    } catch (cause) {
      toaster.error(cause instanceof Error ? cause.message : t("The invoice could not be updated."))
    }
  }

  function removeInvoice() {
    if (!invoice) return
    const record = invoice
    try {
      store.actions.deleteInvoice(record.id)
      deletingInvoice = record
      dialog = null
    } catch (cause) {
      toaster.error(cause instanceof Error ? cause.message : t("The invoice could not be updated."))
    }
  }

  async function leaveAfterDelete(open: boolean) {
    if (open || !deletingInvoice) return
    await router.navigate(invoicesPath)
    deletingInvoice = undefined
  }
</script>

{#snippet heading({ props, children, state }: Parameters<NonNullable<CardTitleProps["render"]>>[0])}
  <h2 {...props}>{@render children?.(state)}</h2>
{/snippet}

{#if invoice}
  {@const record = invoice}
  {@const total = money(record.total, language)}
  {@const confirmation = recordPayment
    ? "Records a " + total + " payment for " + record.number
    : "Voids " + record.number + " for " + (company?.name ?? "this client") + " and removes " + total + " from collectible balances"}
  <div class={pageStack}>
    {#snippet title()}{t("Invoice")} <bdi>{record.number}</bdi>{/snippet}
    {#snippet badges()}<InvoiceStatus status={record.status} />{/snippet}
    {#snippet actions()}
      <LinkButton link={linkProps(router, to + "/preview")}><FileText {...icon} />{t("Preview")}</LinkButton>
      {#if editable}<LinkButton link={linkProps(router, to + "/edit")}>{t("Edit invoice")}</LinkButton>{/if}
      {#if editable && record.status === "draft"}<Button variant="primary" onclick={openSend}><Mail {...icon} />{t("Send invoice")}</Button>{/if}
      {#if writable && isOutstanding(record)}<Button variant="primary" onclick={() => { dialog = "pay" }}><Check {...icon} />{t("Mark paid")}</Button>{/if}
      {#if writable}
        <Menu>
          <MenuTrigger>
            {#snippet render({ props })}<Button {...props} size="icon" aria-label={t("Invoice actions")}><MoreHorizontal {...icon} /></Button>{/snippet}
          </MenuTrigger>
          <MenuContent align="end">
            {#if isOutstanding(record)}<MenuItem value="send" onclick={openSend}><MenuItemIcon><Mail {...icon} /></MenuItemIcon>{t("Send invoice")}</MenuItem>{/if}
            <MenuItem value="duplicate" onclick={() => router.navigate(invoicePath(store.actions.duplicateInvoice(record.id)))}>
              <MenuItemIcon><Copy {...icon} /></MenuItemIcon>{t("Duplicate invoice")}
            </MenuItem>
            {#if editable}
              <MenuSeparator />
              {#if record.status === "draft"}
                <MenuItem destructive value="delete" onclick={() => { dialog = "delete" }}>
                  <MenuItemIcon><Trash2 {...icon} /></MenuItemIcon>{t("Delete draft")}
                </MenuItem>
              {:else}
                <MenuItem destructive value="void" onclick={() => { dialog = "void" }}>
                  <MenuItemIcon><Ban {...icon} /></MenuItemIcon>{t("Void invoice")}
                </MenuItem>
              {/if}
            {/if}
          </MenuContent>
        </Menu>
      {/if}
    {/snippet}
    <PageHeader {title} description={company?.name} {badges} back={{ to: invoicesPath, label: t("Back to invoices") }} {actions} />

    <div class="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
      <Card class="min-w-0 gap-3">
        <CardHeader><CardTitle render={heading}>{t("Line items")}</CardTitle></CardHeader>
        <CardContent class="min-w-0">
          <Table class="[--table-padding:0.5rem] sm:[--table-padding:0.75rem]">
            <TableHeader>
              <TableRow>
                <TableHead class="ps-0!">{t("Description")}</TableHead>
                <TableHead class="text-end">{t("Qty")}</TableHead>
                <TableHead class="text-end">{t("Rate")}</TableHead>
                <TableHead class="pe-0! text-end">{t("Amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {#each record.lineItems as line (line.id)}
                <TableRow>
                  <TableCell class="py-3 ps-0! whitespace-normal wrap-anywhere">
                    <span class="block font-medium">{line.name}</span>
                    {#if line.description}<span class="text-xs text-muted-foreground">{line.description}</span>{/if}
                  </TableCell>
                  <TableCell class="text-end"><bdi>{decimal(line.quantity, language)}</bdi></TableCell>
                  <TableCell class="text-end"><bdi>{money(line.price, language)}</bdi></TableCell>
                  <TableCell class="pe-0! text-end font-medium"><bdi>{money(Math.round(line.price * line.quantity), language)}</bdi></TableCell>
                </TableRow>
              {/each}
            </TableBody>
          </Table>
          <div class="mt-4 ms-auto w-full max-w-xs border-t pt-4"><InvoiceTotals invoice={record} /></div>
          {#if record.notes}
            <section class="mt-5 border-t pt-4">
              <h3 class="font-semibold">{t("Notes")}</h3>
              <p dir="auto" class="mt-1.5 whitespace-pre-wrap wrap-anywhere text-muted-foreground">{record.notes}</p>
            </section>
          {/if}
        </CardContent>
      </Card>

      <aside aria-label={t("Invoice details")} class="grid min-w-0 gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-1">
        <Card class="min-w-0 gap-3">
          <CardHeader><CardTitle render={heading}>{t("Bill to")}</CardTitle></CardHeader>
          <CardContent>
            {#if company}<InlineLink to={"/crm/companies/" + encodeURIComponent(company.id)}>{company.name}</InlineLink>{:else}<p>{t("Former client")}</p>{/if}
            {#if contact}<p class="mt-1 wrap-anywhere text-muted-foreground">{contact.name}<br /><bdi>{contact.email}</bdi></p>{/if}
            <address class="mt-3 leading-5 text-muted-foreground not-italic">
              {#each addressLines(company?.address) as line}<div><bdi>{line}</bdi></div>{/each}
            </address>
          </CardContent>
        </Card>
        <Card class="min-w-0 gap-3">
          <CardHeader><CardTitle render={heading}>{t("Invoice activity")}</CardTitle></CardHeader>
          <CardContent>
            <dl class="grid gap-2.5">
              {#each [
                { label: t("Issued"), at: record.issuedAt },
                { label: t("Due"), at: record.dueAt },
                { label: t("Last sent"), at: record.sentAt },
                { label: t("Paid"), at: record.paidAt },
                { label: t("Voided"), at: record.voidedAt },
              ] as { label, at } (label)}
                {#if at}
                  <div class="flex justify-between gap-3">
                    <dt class="text-muted-foreground">{label}</dt>
                    <dd><bdi><time datetime={at}>{date(at, language)}</time></bdi></dd>
                  </div>
                {/if}
              {/each}
              {#if record.sentTo}
                <div class="flex justify-between gap-3">
                  <dt class="shrink-0 text-muted-foreground">{t("Sent to")}</dt>
                  <dd class="wrap-anywhere text-end"><bdi>{record.sentTo}</bdi></dd>
                </div>
              {/if}
            </dl>
          </CardContent>
        </Card>
      </aside>
    </div>

    <Dialog open={dialog === "send"} onOpenChange={(open) => { if (!open) dialog = null }}>
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Send invoice")}</DialogTitle>
          <DialogDescription>{t("{number} · {total} · Due {date}", { number: record.number, total, date: date(record.dueAt, language) })}</DialogDescription>
        </DialogHeader>
        <form novalidate class="mt-4" onsubmit={send}>
          <LabelledField label={t("Recipient email")} {error}>
            <Input type="email" dir="ltr" value={email} oninput={(event) => { email = event.currentTarget.value; error = null }} />
          </LabelledField>
          <DialogFooter class="mt-4">
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary"
              data-agent-confirm={"Sends " + record.number + " for " + total + " to " + (email || "the recipient")}>{t("Send invoice")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <AlertDialog open={dialog === "void" || recordPayment} onOpenChange={(open) => { if (!open) dialog = null }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(recordPayment ? "Mark this invoice paid?" : "Void this invoice?")}</AlertDialogTitle>
          <AlertDialogDescription>
            {recordPayment
              ? t("Confirm that {client} paid {amount} for {number}.", { client: company?.name ?? t("the client"), amount: total, number: record.number })
              : t("{number} will remain in your records and can no longer be collected.", { number: record.number })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <Button variant={recordPayment ? "primary" : "destructive"} data-agent-confirm={confirmation} onclick={confirmStatus}>
            {t(recordPayment ? "Mark paid" : "Void invoice")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog open={dialog === "delete"} onOpenChange={(open) => { if (!open) dialog = null }} onOpenChangeComplete={leaveAfterDelete}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Delete draft {number}?", { number: record.number })}</AlertDialogTitle>
          <AlertDialogDescription>{t("The draft is removed. Sent, paid and void invoices stay on record.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Keep draft")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={"Deletes draft invoice " + record.number + " for " + total} onclick={removeInvoice}>
            {t("Delete draft")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
