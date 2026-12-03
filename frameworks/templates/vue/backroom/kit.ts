/* Shared view parts and domain helpers used by Backroom pages. */
import { createCommentVNode, createTextVNode } from "vue"
import type { Order, PaymentStatus, Product, ProductStatus } from "./data"

export { default as Choice } from "./kit/Choice.vue"
export { default as FulfilmentBadge } from "./kit/FulfilmentBadge.vue"
export { default as InlineLink } from "./kit/InlineLink.vue"
export { default as LabelledField } from "./kit/LabelledField.vue"
export { default as PageHeader } from "./kit/PageHeader.vue"
export { default as PaymentBadge } from "./kit/PaymentBadge.vue"
export { default as PersonAvatar } from "./kit/PersonAvatar.vue"
export { default as PrintPhoto } from "./kit/PrintPhoto.vue"

/** Keep the same text-node boundaries for UI SDK's agent summaries after SSR and hydration. */
export function textNodes(...parts: (string | number)[]) {
  return parts.filter((part) => part !== "").flatMap((part, index) => index === 0
    ? [createTextVNode(String(part))]
    : [createCommentVNode(), createTextVNode(String(part))])
}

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
