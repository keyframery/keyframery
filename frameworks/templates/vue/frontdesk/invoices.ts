import { h } from "vue"

import type { RouteDef } from "./router"
import { listPath } from "./billing/invoice-path"
import InvoiceDetail from "./billing/InvoiceDetail.vue"
import InvoiceEditorPage from "./billing/InvoiceEditorPage.vue"
import InvoiceList from "./billing/InvoiceList.vue"
import InvoicePreviewPage from "./billing/InvoicePreviewPage.vue"

export const invoicesRoutes: RouteDef[] = [
  { pattern: listPath + "/new", title: "Create invoice", permission: "billing:write", crumbs: () => [{ label: "Invoices", to: listPath }, { label: "Create invoice" }], render: () => h(InvoiceEditorPage, { key: "new" }) },
  { pattern: listPath + "/:id/edit", title: "Edit invoice", permission: "billing:write", crumbs: ({ params }) => [{ label: "Invoices", to: listPath }, { label: "Invoice", to: listPath + "/" + params.id }, { label: "Edit invoice" }], render: ({ params }) => h(InvoiceEditorPage, { key: params.id, id: params.id }) },
  { pattern: listPath + "/:id/preview", title: "Invoice preview", permission: "billing:read", layout: "bare", auth: true, render: ({ params }) => h(InvoicePreviewPage, { id: params.id }) },
  { pattern: listPath, title: "Invoices", permission: "billing:read", render: () => h(InvoiceList) },
  { pattern: listPath + "/:id", title: "Invoice", permission: "billing:read", crumbs: () => [{ label: "Invoices", to: listPath }, { label: "Invoice" }], render: ({ params }) => h(InvoiceDetail, { id: params.id }) },
]
