"use client"

import { Ban, Check, Copy, FileText, Mail, MoreHorizontal, Plus } from "lucide-react"
import * as React from "react"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable, type DataTableColumnDef } from "@/components/ui/data-table"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import type { Invoice } from "./data"
import { ErrorPage } from "./errors"
import { date, money, plural } from "./format"
import { useT } from "./i18n"
import { InvoiceEditorPage, InvoiceTotals } from "./invoice-editor"
import { addressLines } from "./invoice-pdf"
import { InvoicePreviewPage } from "./invoice-preview"
import { icon, InlineLink, LabelledField, pageStack, PageHeader } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, toaster, useStore } from "./store"

const listPath = "/billing/invoices"
const invoicePath = (invoice: Invoice) => `${listPath}/${invoice.id}`
const statusLabels = { draft: "Draft", sent: "Sent", overdue: "Overdue", paid: "Paid", void: "Void" }
const isOutstanding = (invoice: Invoice) => invoice.status === "sent" || invoice.status === "overdue"

function InvoiceStatus({ status }: Pick<Invoice, "status">) {
  const variant = status === "paid" ? "success" : status === "overdue" ? "destructive" : status === "draft" ? "outline" : "secondary"
  return <Badge variant={variant}>{statusLabels[status]}</Badge>
}

function InvoiceList() {
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const q = router.query
  const names = new Map(state.companies.map((company) => [company.id, company.name]))
  const rows = state.invoices.map((invoice) => ({ ...invoice, companyName: names.get(invoice.companyId) ?? "Former client" }))
  const columns: DataTableColumnDef<(typeof rows)[number]>[] = [
    {
      id: "number", header: "Invoice", searchable: true, hideable: false, sticky: true,
      sortValue: (invoice) => Number(invoice.number.replace(/^INV-/, "")) || invoice.number,
      cell: (invoice) => (
        <div className="grid justify-items-start @max-[30rem]/data-table:py-1">
          <InlineLink to={invoicePath(invoice)}><bdi>{invoice.number}</bdi></InlineLink>
          <span className="hidden max-w-36 truncate text-[11px] text-muted-foreground @max-[30rem]/data-table:block">{invoice.companyName}</span>
        </div>
      ),
    },
    { id: "companyName", header: "Client", searchable: true, hideBelow: "sm", cell: (invoice) => <span className="text-muted-foreground">{invoice.companyName}</span> },
    { id: "issuedAt", header: "Issued", hideBelow: "lg", cell: (invoice) => <span className="text-muted-foreground">{date(invoice.issuedAt)}</span> },
    { id: "dueAt", header: "Due date", hideBelow: "md", cell: (invoice) => <span className="text-muted-foreground">{date(invoice.dueAt)}</span> },
    {
      id: "status", header: "Status",
      filter: { options: Object.entries(statusLabels).map(([value, label]) => ({ value, label })) },
      cell: (invoice) => <InvoiceStatus status={invoice.status} />,
    },
    { id: "total", header: "Total", align: "end", cell: (invoice) => <bdi className="font-medium">{money(invoice.total)}</bdi> },
  ]
  const summary = [
    { label: "Outstanding", invoices: rows.filter(isOutstanding) },
    { label: "Overdue", invoices: rows.filter((invoice) => invoice.status === "overdue") },
    { label: "Collected", invoices: rows.filter((invoice) => invoice.status === "paid") },
  ]
  const sortParam = q.get("sort") ?? "-number"
  const sortId = sortParam.replace(/^-/, "")
  const sort = columns.some((column) => column.id === sortId)
    ? { id: sortId, direction: sortParam.startsWith("-") ? "descending" as const : "ascending" as const }
    : { id: "number", direction: "descending" as const }

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Invoices")}
        description="Track client bills and payments across your workspace."
        actions={router.canOpen(`${listPath}/new`) && (
          <Button variant="primary" render={<a {...linkProps(router, `${listPath}/new`)} />}><Plus {...icon} />{t("Create invoice")}</Button>
        )}
      />
      <Card style={{ paddingBlock: 0 }}>
        <dl className="m-0 grid grid-cols-3 divide-x divide-border rtl:divide-x-reverse">
          {summary.map(({ label, invoices }) => (
            <div key={label} className="flex min-w-0 flex-col gap-1 px-3 py-3 sm:gap-1.5 sm:px-5 sm:py-4">
              <dt className="text-xs text-muted-foreground sm:text-[13px]">{label}</dt>
              <dd className="text-sm font-semibold tracking-tight tabular-nums sm:text-2xl"><bdi>{money(invoices.reduce((sum, invoice) => sum + invoice.total, 0))}</bdi></dd>
              <dd className="text-xs text-muted-foreground">{plural(invoices.length, "invoice")}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <DataTable
        label={t("Invoices")}
        data={rows}
        columns={columns}
        selectable={false}
        searchPlaceholder="Search invoices or clients"
        search={q.get("q") ?? ""}
        onSearchChange={(value) => router.setQuery({ q: value, page: null })}
        filters={{ status: q.get("status")?.split(",").filter((value) => Object.hasOwn(statusLabels, value)) ?? [] }}
        onFiltersChange={(filters) => router.setQuery({ status: filters.status?.join(",") ?? null, page: null })}
        sort={sort}
        onSortChange={(value) => router.setQuery({ sort: value ? `${value.direction === "descending" ? "-" : ""}${value.id}` : null, page: null })}
        page={Math.max(1, Number(q.get("page")) || 1)}
        onPageChange={(value) => router.setQuery({ page: value > 1 ? String(value) : null })}
        hiddenColumns={q.get("hidden")?.split(",") ?? []}
        onHiddenColumnsChange={(value) => router.setQuery({ hidden: value.join(",") })}
        pageSize={[10, 25, 50].includes(Number(q.get("size"))) ? Number(q.get("size")) : 10}
        onPageSizeChange={(value) => router.setQuery({ size: value === 10 ? null : String(value), page: null })}
        pageSizes={[10, 25, 50]}
        emptyTitle="No matching invoices"
        emptyDescription="Try a different search or clear the status filter."
      />
    </div>
  )
}

function InvoiceDetail({ id }: { id: string }) {
  const { state } = useStore()
  const invoice = state.invoices.find((record) => record.id === id)
  return invoice ? <InvoiceRecord key={id} invoice={invoice} /> : <ErrorPage code="404" />
}

function InvoiceRecord({ invoice }: { invoice: Invoice }) {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const to = invoicePath(invoice)
  const canWrite = can(state, "billing:write")
  const editable = canWrite && invoice.status !== "void" && invoice.status !== "paid"
  const company = state.companies.find((record) => record.id === invoice.companyId)
  const contact = state.contacts.find((record) => record.id === invoice.contactId)
  const [dialog, setDialog] = React.useState<"send" | "pay" | "void" | null>(null)
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const openSend = () => {
    setEmail(invoice.sentTo ?? contact?.email ?? "")
    setError(null)
    setDialog("send")
  }
  const recordPayment = dialog === "pay"
  const statusAction = recordPayment ? "Mark paid" : "Void invoice"
  const confirmation = recordPayment
    ? `Records a ${money(invoice.total)} payment for ${invoice.number}`
    : `Voids ${invoice.number} for ${company?.name ?? "this client"} and removes ${money(invoice.total)} from collectible balances`

  return (
    <div className={pageStack}>
      <PageHeader
        title={<>{t("Invoice")} <bdi>{invoice.number}</bdi></>}
        description={company?.name}
        badges={<InvoiceStatus status={invoice.status} />}
        back={{ to: listPath, label: "Back to invoices" }}
        actions={
          <>
            <Button render={<a {...linkProps(router, `${to}/preview`)} />}><FileText {...icon} />Preview</Button>
            {editable && <Button render={<a {...linkProps(router, `${to}/edit`)} />}>{t("Edit invoice")}</Button>}
            {editable && invoice.status === "draft" && <Button variant="primary" onClick={openSend}><Mail {...icon} />Send invoice</Button>}
            {canWrite && isOutstanding(invoice) && <Button variant="primary" onClick={() => setDialog("pay")}><Check {...icon} />Mark paid</Button>}
            {canWrite && (
              <Menu>
                <MenuTrigger render={<Button size="icon" aria-label="Invoice actions" />}><MoreHorizontal {...icon} /></MenuTrigger>
                <MenuContent align="end">
                  {isOutstanding(invoice) && <MenuItem value="send" onClick={openSend}><MenuItemIcon><Mail {...icon} /></MenuItemIcon>Send invoice</MenuItem>}
                  <MenuItem value="duplicate" onClick={() => router.navigate(invoicePath(actions.duplicateInvoice(invoice.id)))}>
                    <MenuItemIcon><Copy {...icon} /></MenuItemIcon>Duplicate invoice
                  </MenuItem>
                  {editable && (
                    <>
                      <MenuSeparator />
                      <MenuItem destructive value="void" onClick={() => setDialog("void")}>
                        <MenuItemIcon><Ban {...icon} /></MenuItemIcon>Void invoice
                      </MenuItem>
                    </>
                  )}
                </MenuContent>
              </Menu>
            )}
          </>
        }
      />

      <div className="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Card className="min-w-0 gap-3">
          <CardHeader><CardTitle render={<h2 />}>Line items</CardTitle></CardHeader>
          <CardContent className="min-w-0">
            <Table className="[--table-padding:0.5rem] sm:[--table-padding:0.75rem]">
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-0!">Description</TableHead>
                  <TableHead className="text-end">Qty</TableHead>
                  <TableHead className="text-end">Rate</TableHead>
                  <TableHead className="pe-0! text-end">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoice.lineItems.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="py-3 ps-0! whitespace-normal wrap-anywhere">
                      <span className="block font-medium">{line.name}</span>
                      {line.description && <span className="text-xs text-muted-foreground">{line.description}</span>}
                    </TableCell>
                    <TableCell className="text-end">{line.quantity}</TableCell>
                    <TableCell className="text-end"><bdi>{money(line.price)}</bdi></TableCell>
                    <TableCell className="pe-0! text-end font-medium"><bdi>{money(Math.round(line.price * line.quantity))}</bdi></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 ms-auto w-full max-w-xs border-t pt-4"><InvoiceTotals invoice={invoice} /></div>
            {invoice.notes && (
              <section className="mt-5 border-t pt-4">
                <h3 className="font-semibold">Notes</h3>
                <p className="mt-1.5 whitespace-pre-wrap wrap-anywhere text-muted-foreground">{invoice.notes}</p>
              </section>
            )}
          </CardContent>
        </Card>

        <aside aria-label="Invoice details" className="grid min-w-0 gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-1">
          <Card className="min-w-0 gap-3">
            <CardHeader><CardTitle render={<h2 />}>Bill to</CardTitle></CardHeader>
            <CardContent>
              {company ? <InlineLink to={`/crm/companies/${company.id}`}>{company.name}</InlineLink> : <p>Former client</p>}
              {contact && <p className="mt-1 wrap-anywhere text-muted-foreground">{contact.name}<br /><bdi>{contact.email}</bdi></p>}
              <address className="mt-3 leading-5 text-muted-foreground not-italic">
                {addressLines(company?.address).map((line) => <div key={line}>{line}</div>)}
              </address>
            </CardContent>
          </Card>
          <Card className="min-w-0 gap-3">
            <CardHeader><CardTitle render={<h2 />}>Invoice activity</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-2.5">
                {[
                  { label: "Issued", at: invoice.issuedAt },
                  { label: "Due", at: invoice.dueAt },
                  { label: "Last sent", at: invoice.sentAt },
                  { label: "Paid", at: invoice.paidAt },
                  { label: "Voided", at: invoice.voidedAt },
                ].filter((entry) => entry.at).map(({ label, at }) => (
                  <div className="flex justify-between gap-3" key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd><time dateTime={at}>{date(at!)}</time></dd>
                  </div>
                ))}
                {invoice.sentTo && <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">Sent to</dt>
                  <dd className="wrap-anywhere text-end"><bdi>{invoice.sentTo}</bdi></dd>
                </div>}
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
      <Dialog open={dialog === "send"} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <DialogBackdrop />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send invoice</DialogTitle>
            <DialogDescription>{invoice.number} · {money(invoice.total)} · Due {date(invoice.dueAt)}</DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={(event) => {
            event.preventDefault()
            try {
              actions.sendInvoice(invoice.id, email)
              setDialog(null)
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "The invoice could not be sent.")
            }
          }}>
            <LabelledField label="Recipient email" error={error}>
              <Input type="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); setError(null) }} />
            </LabelledField>
            <DialogFooter className="mt-4">
              <DialogClose>Cancel</DialogClose>
              <Button type="submit" variant="primary" data-agent-confirm={`Sends ${invoice.number} for ${money(invoice.total)} to ${email || "the recipient"}`}>Send invoice</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={dialog === "void" || dialog === "pay"} onOpenChange={(open) => { if (!open) setDialog(null) }}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{statusAction}?</AlertDialogTitle>
            <AlertDialogDescription>
              {recordPayment ? `Confirm that ${company?.name ?? "the client"} paid ${money(invoice.total)} for ${invoice.number}.` : `${invoice.number} will remain in your records and can no longer be collected.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Cancel</AlertDialogClose>
            <Button
              variant={recordPayment ? "primary" : "destructive"}
              data-agent-confirm={confirmation}
              onClick={() => {
                try {
                  if (recordPayment) actions.markInvoicePaid(invoice.id)
                  else actions.voidInvoice(invoice.id)
                  setDialog(null)
                } catch (cause) {
                  toaster.error(cause instanceof Error ? cause.message : "The invoice could not be updated.")
                }
              }}
            >{statusAction}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export const invoicesRoutes: RouteDef[] = [
  { pattern: `${listPath}/new`, title: "Create invoice", permission: "billing:write", crumbs: () => [{ label: "Invoices", to: listPath }, { label: "Create invoice" }], render: () => <InvoiceEditorPage key="new" /> },
  { pattern: `${listPath}/:id/edit`, title: "Edit invoice", permission: "billing:write", crumbs: ({ params }) => [{ label: "Invoices", to: listPath }, { label: "Invoice", to: `${listPath}/${params.id}` }, { label: "Edit invoice" }], render: ({ params }) => <InvoiceEditorPage key={params.id} id={params.id} /> },
  { pattern: `${listPath}/:id/preview`, title: "Invoice preview", permission: "billing:read", layout: "bare", auth: true, render: ({ params }) => <InvoicePreviewPage id={params.id} /> },
  { pattern: listPath, title: "Invoices", permission: "billing:read", render: () => <InvoiceList /> },
  { pattern: `${listPath}/:id`, title: "Invoice", permission: "billing:read", crumbs: () => [{ label: "Invoices", to: listPath }, { label: "Invoice" }], render: ({ params }) => <InvoiceDetail id={params.id} /> },
]
