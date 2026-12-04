/* Shared page layout, status labels and export helpers for Backroom. */
import type { Order, PaymentStatus, Product, ProductStatus } from "./data"

export { default as PageHeader } from "./page-header.svelte"
export { default as LabelledField } from "./labelled-field.svelte"
export { default as Choice } from "./choice.svelte"
export { default as PaymentBadge } from "./payment-badge.svelte"
export { default as FulfilmentBadge } from "./fulfilment-badge.svelte"
export { default as PersonAvatar } from "./person-avatar.svelte"
export { default as PrintPhoto } from "./print-photo.svelte"
export { default as InlineLink } from "./inline-link.svelte"

export const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

/** The page's vertical rhythm, which follows the density setting. */
export const pageStack = "flex flex-col gap-[var(--br-section)] [--segmented-control-height:1.5rem] [--tabs-height:1.75rem]"

export type Option = { value: string; label: string; disabled?: boolean }

export const PAYMENT: Record<PaymentStatus, { label: string; variant: "secondary" | "outline" | "destructive" | "success" }> = {
  paid: { label: "Paid", variant: "secondary" },
  pending: { label: "Payment due", variant: "outline" },
  partially_refunded: { label: "Partly refunded", variant: "outline" },
  refunded: { label: "Refunded", variant: "destructive" },
  voided: { label: "Voided", variant: "outline" },
}

export const PRODUCT_STATUS: Record<ProductStatus, { label: string; variant: "success" | "outline" | "secondary" }> = {
  active: { label: "Active", variant: "success" },
  draft: { label: "Draft", variant: "outline" },
  archived: { label: "Archived", variant: "secondary" },
}

export const itemsIn = (order: Order) => order.lines.reduce((n, line) => n + line.quantity, 0)
export const stockOf = (product: Product) => product.variants.reduce((n, v) => n + v.stock, 0)

/** How a text link looks: the words only, no surface at rest or on hover, an underline under the pointer.
    (A control gets a surface; a link doesn't.) The button's sheen is a background image, so it goes too:
    left on, it draws a faint grey chip behind every name and order number. */
export const linkLook =
  "h-auto rounded-[4px] bg-none! px-0 py-0.5 font-semibold shadow-none! dark:bg-none! dark:shadow-none! not-data-disabled:hover:bg-transparent! not-data-disabled:active:bg-transparent! hover:underline underline-offset-4 decoration-foreground/30 focus-visible:ring-offset-1"

/** Downloads text as a file in the browser. */
export function downloadText(name: string, text: string, type = "text/csv") {
  /* A byte order mark so spreadsheet apps read € and accented names as UTF-8. */
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: `${type};charset=utf-8` }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const csvCell = (value: string | number) => {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
