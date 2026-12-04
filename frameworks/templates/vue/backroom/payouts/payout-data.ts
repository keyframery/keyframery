import type { Payout, PayoutStatus } from "../data"
import { storeSlug } from "../export"
import { day, plural, weekday } from "../format"
import { csvCell, downloadText } from "../kit"
import { customerOf, type State, type useStore } from "../store"

export const PAYOUT_STATUS: Record<PayoutStatus, { label: string }> = {
  paid: { label: "Paid" },
  in_transit: { label: "In transit" },
  scheduled: { label: "Scheduled" },
}

export const longDay = (iso: string) => `${weekday(iso)} ${day(iso)}`
export const payments = (p: Payout) => p.lines.filter((l) => l.kind === "charge").length

/* ------------------------------------------------------------------ CSV */

const euros = (cents: number) => (cents / 100).toFixed(2)

function payoutCsv(state: State, list: Payout[]) {
  const header = ["Payout", "Status", "Sent (UTC)", "Arrives (UTC)", "Bank", "Type", "Order", "Customer", "Taken (UTC)", "Gross", "Fee", "Net", "Currency"]
  const rows = list.flatMap((p) =>
    p.lines.map((l) => [
      p.id,
      PAYOUT_STATUS[p.status].label,
      p.initiatedAt.slice(0, 16).replace("T", " "),
      p.arrivesAt.slice(0, 16).replace("T", " "),
      p.bank,
      l.kind === "charge" ? "Payment" : "Refund",
      `#${l.orderNumber}`,
      customerOf(state, l.customerId)?.name ?? "",
      l.at.slice(0, 16).replace("T", " "),
      euros(l.gross),
      euros(-l.fee),
      euros(l.net),
      "EUR",
    ]),
  )
  return { text: [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n", rows: rows.length }
}

export function exportPayouts(state: State, list: Payout[], what: string, toaster: ReturnType<typeof useStore>["toaster"]) {
  const { text, rows } = payoutCsv(state, list)
  const name = `${storeSlug(state)}-payouts-${what}.csv`
  downloadText(name, text)
  toaster.success(`Exported ${plural(rows, "line")}`, { description: name })
}
