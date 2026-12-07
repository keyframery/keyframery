import type { Invoice } from "./data"

export const invoicesPath = "/billing/invoices"
export const invoicePath = ({ id }: Pick<Invoice, "id">) => `${invoicesPath}/${encodeURIComponent(id)}`
export const isOutstanding = ({ status }: Invoice) => status === "sent" || status === "overdue"
