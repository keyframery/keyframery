import type { Invoice } from "../data"

export const listPath = "/billing/invoices"
export const invoicePath = (invoice: Invoice) => listPath + "/" + invoice.id
export const isOutstanding = (invoice: Invoice) => invoice.status === "sent" || invoice.status === "overdue"
