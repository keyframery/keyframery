import type { Discount } from "./extras"
import { moneyWhole } from "./format"

export type Status = "Active" | "Scheduled" | "Expired" | "Used up" | "Paused"

export const STATUS_BADGE: Record<Status, "success" | "outline" | "secondary"> = { Active: "success", Scheduled: "outline", Expired: "secondary", "Used up": "secondary", Paused: "outline" }

export function statusOf(d: Discount, used: number): Status {
  const now = Date.now()
  if (d.paused) return "Paused"
  if (d.limit !== null && used >= d.limit) return "Used up"
  if (Date.parse(d.startsAt) > now) return "Scheduled"
  if (d.endsAt && Date.parse(d.endsAt) < now) return "Expired"
  return "Active"
}

/** "10% off", "€20 off", "Free shipping", with the minimum after it. */
export function describe(d: Pick<Discount, "kind" | "value" | "minimum" | "appliesTo">) {
  const what = d.kind === "percent" ? `${d.value}% off` : d.kind === "amount" ? `${moneyWhole(d.value)} off` : "Free shipping"
  const where = d.appliesTo === "all" ? "" : ` ${d.appliesTo} prints`
  const min = d.minimum ? ` over ${moneyWhole(d.minimum)}` : ""
  return `${what}${where}${min}`
}

export type Row = Discount & { uses: number; status: Status; summary: string }
