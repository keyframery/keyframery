import InvoiceDetail from "./invoice-detail.svelte"
import InvoiceEditor from "./invoice-editor.svelte"
import { invoicePath, invoicesPath } from "./invoice-paths"
import InvoicePreview from "./invoice-preview.svelte"
import Invoices from "./invoices.svelte"
import { page, type RouteDef } from "./router.svelte"

const list = { label: "Invoices", to: invoicesPath }

export const invoicesRoutes: RouteDef[] = [
  {
    pattern: `${invoicesPath}/new`, title: "Create invoice", permission: "billing:write",
    crumbs: () => [list, { label: "Create invoice" }],
    render: page(InvoiceEditor, () => ({}), () => "new"),
  },
  {
    pattern: `${invoicesPath}/:id/edit`, title: "Edit invoice", permission: "billing:write",
    crumbs: ({ params }) => [list, { label: "Invoice", to: invoicePath({ id: params.id }) }, { label: "Edit invoice" }],
    render: page(InvoiceEditor, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
  {
    pattern: `${invoicesPath}/:id/preview`, title: "Invoice preview", permission: "billing:read", layout: "bare", auth: true,
    render: page(InvoicePreview, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
  { pattern: invoicesPath, title: "Invoices", permission: "billing:read", render: page(Invoices) },
  {
    pattern: `${invoicesPath}/:id`, title: "Invoice", permission: "billing:read",
    crumbs: () => [list, { label: "Invoice" }],
    render: page(InvoiceDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
