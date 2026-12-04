import { iso } from "./data"
import type { Discount, DiscountKind } from "./extras"
import { moneyWhole } from "./format"

export { default as DiscountsPage } from "./discounts/DiscountsPage.vue"

export type Status = "Active" | "Scheduled" | "Expired" | "Used up" | "Paused"

export const STATUS_BADGE: Record<Status, "success" | "outline" | "secondary"> = { Active: "success", Scheduled: "outline", Expired: "secondary", "Used up": "secondary", Paused: "outline" }
export const COLLECTIONS = ["all", "Coast", "Walks", "Places", "Kitchen"] as const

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

export type Draft = { code: string; kind: DiscountKind; value: number | null; minimum: number | null; appliesTo: Discount["appliesTo"]; startsAt: string | null; endsAt: string | null; limited: boolean; limit: number | null }

export const toDraft = (d?: Discount): Draft =>
  d
    ? { code: d.code, kind: d.kind, value: d.kind === "amount" ? d.value / 100 : d.value, minimum: d.minimum / 100, appliesTo: d.appliesTo, startsAt: d.startsAt.slice(0, 10), endsAt: d.endsAt?.slice(0, 10) ?? null, limited: d.limit !== null, limit: d.limit }
    : { code: "", kind: "percent", value: 10, minimum: 0, appliesTo: "all", startsAt: new Date().toISOString().slice(0, 10), endsAt: null, limited: false, limit: 100 }

export const randomCode = () => {
  const words = ["HARBOUR", "TIDE", "SHORE", "GALWAY", "PRINTS", "COAST", "FRAME"]
  return `${words[Math.floor(Math.random() * words.length)]}${Math.floor(10 + Math.random() * 40)}`
}

export const TEMPLATE = "code,kind,value,minimum,applies_to,starts,ends,limit\r\nSPRING15,percent,15,0,all,2027-03-01,2027-03-31,200\r\nKITCHEN10,amount,10,50,Kitchen,2027-01-10,,\r\n"

/** A real calendar day written as YYYY-MM-DD: 2026-02-30 and 2026-99-99 are not. */
function isDay(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

/** Reads the CSV the Export button writes. Returns the discounts and a reason for each line it skipped. */
export function parseCsv(text: string): { list: Discount[]; skipped: string[] } {
  const [head, ...lines] = text.trim().split(/\r?\n/)
  const keys = head.split(",").map((k) => k.trim().toLowerCase())
  const list: Discount[] = []
  const skipped: string[] = []
  lines.forEach((line, i) => {
    const cells = Object.fromEntries(line.split(",").map((v, j) => [keys[j], v.trim()]))
    const code = (cells.code ?? "").toUpperCase()
    const kind = cells.kind as DiscountKind
    const value = Number(cells.value)
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) return skipped.push(`Line ${i + 2}: "${cells.code ?? ""}" isn't a code.`)
    if (!["percent", "amount", "shipping"].includes(kind)) return skipped.push(`Line ${i + 2}: kind must be percent, amount or shipping.`)
    if (kind !== "shipping" && !(value > 0)) return skipped.push(`Line ${i + 2}: ${code} needs a value above 0.`)
    if (!isDay(cells.starts)) return skipped.push(`Line ${i + 2}: ${code} needs a start date like 2027-03-01.`)
    if (cells.ends && !isDay(cells.ends)) return skipped.push(`Line ${i + 2}: ${code} needs an end date like 2027-03-31, or none.`)
    if (cells.ends && cells.ends < cells.starts) return skipped.push(`Line ${i + 2}: ${code} ends before it starts.`)
    list.push({
      id: `d${Date.now().toString(36)}${i}`,
      code,
      kind,
      value: kind === "amount" ? Math.round(value * 100) : kind === "percent" ? Math.round(value) : 0,
      minimum: Math.round(Number(cells.minimum || 0) * 100),
      appliesTo: (["Coast", "Walks", "Places", "Kitchen"].includes(cells.applies_to) ? cells.applies_to : "all") as Discount["appliesTo"],
      startsAt: iso(Date.parse(`${cells.starts}T00:00:00Z`)),
      endsAt: cells.ends ? iso(Date.parse(`${cells.ends}T23:59:00Z`)) : undefined,
      limit: cells.limit ? Number(cells.limit) : null,
      used: 0,
      paused: false,
    })
  })
  return { list, skipped }
}
