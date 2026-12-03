import type { Customer, Order } from "../data"
import { date, money, plural } from "../format"
import { itemsIn } from "../kit"
import { type PdfDocument, type PdfImage, type PdfPage, PAGE, wrap } from "../pdf"
import type { State, useStore } from "../store"

const DAY = 86_400_000

/** The invoice's number: the order's, so the two are easy to match. */
export const invoiceNumber = (order: Order) => `INV-${order.number}`
/** Where wholesale customers pay an invoice. The account the payouts go to. */
export const IBAN = "IE29 AIBK 9311 5212 3444 17"

export const addressLines = (a: Order["address"]) => [a.line1, `${a.city} ${a.postcode}`.trim(), a.country]

/** What an invoice says about its payment: paid on a day, due by a day, refunded, or void. */
export function paymentNote(order: Order) {
  if (order.status === "cancelled") return { label: "Cancelled", detail: order.refunded ? `Refunded in full, ${money(order.refunded)}` : "Payment voided" }
  if (order.payment === "pending") return { label: "Payment due", detail: `Due by ${date(Date.parse(order.createdAt) + 30 * DAY)}` }
  const paid = order.events.find((e) => e.kind === "paid")?.at ?? order.createdAt
  if (order.payment === "refunded") return { label: "Refunded", detail: `Paid ${date(paid)}, refunded in full` }
  if (order.payment === "partially_refunded") return { label: "Partly refunded", detail: `Paid ${date(paid)}` }
  return { label: "Paid", detail: `Paid ${date(paid)} by ${order.channel === "marketplace" ? "the marketplace" : "card"}` }
}

export const muted = "text-muted-foreground print:text-neutral-500"
export const rule = "border-border print:border-neutral-200"

/* ------------------------------------------------------------------ the PDF */

const MARGIN = 46
const RIGHT = PAGE.width - MARGIN

function pdfHeader(page: PdfPage, state: State, title: string, meta: string[]) {
  const s = state.settings
  page.text(s.name, MARGIN, 60, { size: 15, bold: true })
  let y = 76
  for (const line of [s.legalName, ...addressLines(s.address), `${s.email} · ${s.phone}`]) {
    page.text(line, MARGIN, y, { size: 9, gray: 0.42 })
    y += 12
  }
  page.text(title, RIGHT, 64, { size: 22, bold: true, align: "right" })
  meta.forEach((line, i) => page.text(line, RIGHT, 84 + i * 13, { size: 9.5, bold: i === 0, gray: i === 0 ? 0 : 0.42, align: "right" }))
  return Math.max(y, 84 + meta.length * 13) + 14
}

function pdfField(page: PdfPage, x: number, top: number, label: string, lines: { text: string; bold?: boolean; gray?: number; size?: number }[]) {
  page.text(label.toUpperCase(), x, top, { size: 7.5, gray: 0.42, bold: true })
  let y = top + 14
  for (const l of lines) {
    page.text(l.text, x, y, { size: l.size ?? 9.5, bold: l.bold, gray: l.gray ?? 0 })
    y += (l.size ?? 9.5) + 4
  }
  return y
}

export function invoicePage(doc: PdfDocument, state: State, order: Order, customer: Customer | undefined) {
  const page = doc.addPage()
  const note = paymentNote(order)
  let y = pdfHeader(page, state, "Invoice", [invoiceNumber(order), `Issued ${date(order.createdAt)}`, `Order #${order.number}`])
  page.line(MARGIN, y, RIGHT, y)
  y += 22
  const col = (RIGHT - MARGIN) / 3
  const bill = [{ text: customer?.name ?? "Customer", bold: true }, ...(customer?.company ? [{ text: customer.company }] : []), ...(customer ? addressLines(customer.address).map((text) => ({ text })) : []), ...(customer ? [{ text: customer.email, gray: 0.42 }] : [])]
  const ship = [{ text: customer?.name ?? "Customer", bold: true }, ...addressLines(order.address).map((text) => ({ text })), { text: order.shippingMethod, gray: 0.42 }]
  const ends = [pdfField(page, MARGIN, y, "Bill to", bill), pdfField(page, MARGIN + col, y, "Ship to", ship), pdfField(page, MARGIN + col * 2, y, note.label === "Payment due" ? "Payment" : "Status", [{ text: note.label, bold: true }, { text: note.detail, gray: 0.42 }])]
  y = Math.max(...ends) + 18

  const qtyX = RIGHT - 190
  const priceX = RIGHT - 100
  page.text("ITEM", MARGIN, y, { size: 7.5, gray: 0.42, bold: true })
  page.text("QTY", qtyX, y, { size: 7.5, gray: 0.42, bold: true, align: "right" })
  page.text("PRICE", priceX, y, { size: 7.5, gray: 0.42, bold: true, align: "right" })
  page.text("AMOUNT", RIGHT, y, { size: 7.5, gray: 0.42, bold: true, align: "right" })
  y += 7
  page.line(MARGIN, y, RIGHT, y)
  for (const line of order.lines) {
    y += 16
    page.text(line.name, MARGIN, y, { size: 9.5, bold: true })
    page.text(String(line.quantity), qtyX, y, { size: 9.5, align: "right" })
    page.text(money(line.price), priceX, y, { size: 9.5, align: "right" })
    page.text(money(line.price * line.quantity), RIGHT, y, { size: 9.5, align: "right" })
    y += 12
    page.text(line.variantTitle, MARGIN, y, { size: 9, gray: 0.42 })
    y += 9
    page.line(MARGIN, y, RIGHT, y)
  }

  y += 18
  const labelX = RIGHT - 200
  const row = (label: string, value: string, opts: { bold?: boolean; gray?: number } = {}) => {
    page.text(label, labelX, y, { size: 9.5, gray: opts.gray ?? 0.42, bold: opts.bold })
    page.text(value, RIGHT, y, { size: 9.5, align: "right", bold: opts.bold, gray: opts.gray === undefined ? 0 : opts.gray })
    y += 15
  }
  row("Subtotal", money(order.subtotal))
  if (order.discount > 0) row(`Discount${order.discountCode ? ` (${order.discountCode})` : ""}`, `−${money(order.discount)}`)
  row("Shipping", money(order.shipping))
  page.line(labelX, y - 9, RIGHT, y - 9)
  y += 3
  row("Total", money(order.total), { bold: true, gray: 0 })
  row("Includes VAT at 23%", money(order.tax), { gray: 0.42 })
  if (order.refunded > 0) row("Refunded", `−${money(order.refunded)}`)
  const balance = order.payment === "pending" && order.status !== "cancelled" ? order.total : 0
  row(balance ? "Balance due" : "Amount paid", money(balance || (order.status === "cancelled" ? 0 : order.total - order.refunded)), { bold: true, gray: 0 })

  const s = state.settings
  const footer = balance ? `Please pay by bank transfer to ${s.legalName}, IBAN ${IBAN}, quoting ${invoiceNumber(order)}.` : "Thank you for your order."
  page.line(MARGIN, PAGE.height - 78, RIGHT, PAGE.height - 78)
  wrap(footer, RIGHT - MARGIN, 9).forEach((l, i) => page.text(l, MARGIN, PAGE.height - 60 + i * 12, { size: 9, gray: 0.42 }))
  page.text(`${s.legalName} · VAT ${s.vatNumber} · Registered in Ireland`, MARGIN, PAGE.height - 44, { size: 9, gray: 0.42 })
}

async function photoBytes(src: string) {
  const response = await fetch(src)
  if (!response.ok) throw new Error(`${src}: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

export async function packingSlipPage(doc: PdfDocument, state: State, order: Order, customer: Customer | undefined) {
  const images = new Map<string, PdfImage | null>()
  for (const line of order.lines) if (!images.has(line.photo)) images.set(line.photo, doc.addJpeg(line.photo, await photoBytes(line.photo).catch(() => new Uint8Array())))
  const page = doc.addPage()
  const s = state.settings
  page.text(s.name, MARGIN, 60, { size: 15, bold: true })
  page.text(addressLines(s.address).join(", "), MARGIN, 76, { size: 9, gray: 0.42 })
  page.text("Packing slip", RIGHT, 64, { size: 22, bold: true, align: "right" })
  page.text(`Order #${order.number}`, RIGHT, 84, { size: 9.5, bold: true, align: "right" })
  page.text(`Placed ${date(order.createdAt)}`, RIGHT, 97, { size: 9.5, gray: 0.42, align: "right" })
  let y = 118
  page.line(MARGIN, y, RIGHT, y)
  y += 22
  page.text("SHIP TO", MARGIN, y, { size: 7.5, gray: 0.42, bold: true })
  page.text("SHIPPING", RIGHT, y, { size: 7.5, gray: 0.42, bold: true, align: "right" })
  page.text(order.shippingMethod, RIGHT, y + 16, { size: 9.5, bold: true, align: "right" })
  page.text(order.tracking ? `${order.tracking.carrier} ${order.tracking.number}` : "Tracking added on dispatch", RIGHT, y + 30, { size: 9.5, gray: 0.42, align: "right" })
  y += 22
  page.text(customer?.name ?? "Customer", MARGIN, y, { size: 16, bold: true })
  y += 6
  for (const line of [...(customer?.company ? [customer.company] : []), ...addressLines(order.address)]) {
    y += 17
    page.text(line, MARGIN, y, { size: 13 })
  }
  y += 28
  page.text("ITEM", MARGIN + 28, y, { size: 7.5, gray: 0.42, bold: true })
  page.text("QTY", RIGHT, y, { size: 7.5, gray: 0.42, bold: true, align: "right" })
  y += 7
  page.line(MARGIN, y, RIGHT, y)
  for (const line of order.lines) {
    const top = y + 10
    page.rect(MARGIN, top + 13, 12, 12, { stroke: 0.35 })
    const img = images.get(line.photo)
    if (img) page.image(img, MARGIN + 28, top, 38, 38)
    const sku = state.products.flatMap((p) => p.variants).find((v) => v.id === line.variantId)?.sku ?? ""
    page.text(line.name, MARGIN + 78, top + 12, { size: 10, bold: true })
    page.text(line.variantTitle, MARGIN + 78, top + 25, { size: 9, gray: 0.42 })
    page.text(sku, MARGIN + 78, top + 36, { size: 8, gray: 0.42 })
    page.text(String(line.quantity), RIGHT, top + 24, { size: 14, bold: true, align: "right" })
    y = top + 48
    page.line(MARGIN, y, RIGHT, y)
  }
  y += 20
  page.text(`${plural(itemsIn(order), "item")} in this parcel`, MARGIN, y, { size: 9.5, gray: 0.42 })
  page.text("Packed by ______________", RIGHT, y, { size: 9.5, gray: 0.42, align: "right" })
  page.line(MARGIN, PAGE.height - 66, RIGHT, PAGE.height - 66)
  page.text(`Thank you for buying from ${s.name}. Anything not right? Write to ${s.email} within 30 days.`, MARGIN, PAGE.height - 48, { size: 9, gray: 0.42 })
}

export function downloadPdf(name: string, bytes: Uint8Array, toaster: ReturnType<typeof useStore>["toaster"]) {
  const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: "application/pdf" }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toaster.success("PDF downloaded", { description: name })
}
