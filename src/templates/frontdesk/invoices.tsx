"use client"

import { placeholder, records } from "./placeholder"

export const invoicesRoutes = [
  placeholder("/billing/invoices/new", "Create invoice", { permission: "billing:write" }),
  placeholder("/billing/invoices/:id/edit", "Edit invoice", { permission: "billing:write" }),
  placeholder("/billing/invoices/:id/preview", "Invoice preview", { permission: "billing:read", layout: "bare", auth: true }),
  ...records("/billing/invoices", "Invoices", "Invoice", "billing:read"),
]
