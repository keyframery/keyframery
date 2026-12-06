import { companies, contacts } from "./crm"
import { iso, onDay, recordId, type Cents, type Iso } from "./shared"

export type Plan = {
  id: string
  name: string
  price: Cents
  yearlyPrice: Cents
  seats: number
  storageGb: number
  description: string
  features: string[]
}

export type InvoiceLine = { id: string; name: string; description?: string; quantity: number; price: Cents }
export type Invoice = {
  id: string
  number: string
  companyId: string
  contactId?: string
  issuedAt: Iso
  dueAt: Iso
  paidAt?: Iso
  sentAt?: Iso
  sentTo?: string
  voidedAt?: Iso
  status: "draft" | "sent" | "overdue" | "paid" | "void"
  lineItems: InvoiceLine[]
  /** Tax is a whole percentage. Discount is an amount in cents. */
  taxRate: number
  discount: Cents
  subtotal: Cents
  tax: Cents
  total: Cents
  currency: "USD"
  notes: string
}
export type Subscription = {
  id: string
  companyId: string
  planId: string
  status: "active" | "trialing" | "paused" | "canceled"
  interval: "monthly" | "yearly"
  seats: number
  mrr: Cents
  startedAt: Iso
  renewsAt: Iso
  endedAt?: Iso
}
export type MrrMonth = {
  month: Iso
  mrr: Cents
  newMrr: Cents
  expansion: Cents
  contraction: Cents
  churn: Cents
  activeSubscriptions: number
  customersLost: number
  cashIn: Cents
  cashOut: Cents
}
export type PaymentMethod = { id: string; brand: string; last4: string; expiry: string; primary: boolean }
export type BillingReceipt = { id: string; date: Iso; amount: Cents; status: "paid" | "due"; planId: string }

export const plans: Plan[] = [
  { id: "starter", name: "Starter", price: 19_900, yearlyPrice: 199_000, seats: 10, storageGb: 10, description: "For a single clinic getting organized.", features: ["Online booking", "Appointment reminders", "Shared calendar", "Email support"] },
  { id: "growth", name: "Growth", price: 54_900, yearlyPrice: 549_000, seats: 30, storageGb: 100, description: "For growing teams and multi-location practices.", features: ["Everything in Starter", "Intake forms", "Advanced reporting", "Priority support"] },
  { id: "scale", name: "Scale", price: 139_900, yearlyPrice: 1_399_000, seats: 100, storageGb: 500, description: "For connected care networks.", features: ["Everything in Growth", "API access", "Single sign-on", "Dedicated onboarding"] },
]
export const workspacePlanId = "growth"

export function monthlyPlanRevenue(plan: Plan, interval: Subscription["interval"]): Cents {
  return interval === "yearly" ? Math.round(plan.yearlyPrice / 12) : plan.price
}

/** Trials and subscriptions that are no longer billing do not contribute to live MRR. */
export function subscriptionMrr(subscription: Subscription): Cents {
  return subscription.status === "active" ? subscription.mrr : 0
}

export const paymentMethods: PaymentMethod[] = [
  { id: "payment-visa", brand: "Visa", last4: "4242", expiry: "08/28", primary: true },
  { id: "payment-mc", brand: "Mastercard", last4: "0386", expiry: "11/29", primary: false },
]

export const billingHistory: BillingReceipt[] = Array.from({ length: 8 }, (_, i) => ({
  id: `LK-26-${String(12 - i).padStart(2, "0")}`,
  date: iso(Date.UTC(2026, 11 - i, 3)), amount: plans[1].price, status: "paid", planId: workspacePlanId,
}))

export function invoiceTotals(lineItems: InvoiceLine[], taxRate: number, discount: Cents) {
  const subtotal = lineItems.reduce((sum, line) => sum + Math.round(line.quantity * line.price), 0)
  const taxable = Math.max(0, subtotal - discount)
  const tax = Math.round(taxable * taxRate / 100)
  return { subtotal, tax, total: taxable + tax }
}

export const subscriptions: Subscription[] = companies.slice(0, 26).map((company, i) => {
  const plan = plans[(i * 7 + 1) % 3]
  const interval = i % 4 === 0 ? "yearly" : "monthly"
  return {
    id: recordId("subscription", i), companyId: company.id, planId: plan.id, interval,
    status: i === 21 ? "canceled" : i === 18 ? "paused" : i >= 24 ? "trialing" : "active",
    seats: Math.min(plan.seats, 4 + (i * 7) % 44), mrr: monthlyPlanRevenue(plan, interval),
    startedAt: onDay(i >= 24 ? -3 : -90 - (i * 23 % 600)), renewsAt: onDay(1 + i % 26),
    endedAt: i === 21 ? onDay(-2) : undefined,
  }
})

export const invoices: Invoice[] = Array.from({ length: 56 }, (_, i) => {
  const companyIndex = i < 2 ? i : (i * 7) % 24
  const company = companies[companyIndex]
  const plan = plans[(i * 5 + 1) % 3]
  const issueDay = -10 - i * 3
  const dueDay = issueDay + 14
  const issuedAt = onDay(issueDay)
  const status = i > 0 && i % 17 === 0 ? "draft" : i > 0 && i % 23 === 0 ? "void"
    : i < 3 || i % 13 === 0 ? (dueDay < 0 ? "overdue" : "sent") : "paid"
  const lineItems: InvoiceLine[] = [
    { id: `invoice-line-${i + 1}-1`, name: `${plan.name} subscription`, description: "Scheduling workspace", quantity: 1, price: i % 4 === 0 ? plan.yearlyPrice : plan.price },
    ...(i % 4 === 0 ? [{ id: `invoice-line-${i + 1}-2`, name: "Rollout support", quantity: 2, price: 18_000 }] : []),
  ]
  const taxRate = i % 3 === 0 ? 5 : 0
  const discount = i % 5 === 0 ? 1_500 : 0
  return {
    id: recordId("invoice", i), number: `INV-${String(1089 - i)}`, companyId: company.id, contactId: contacts[companyIndex * 2].id,
    issuedAt, dueAt: onDay(dueDay), status,
    sentAt: status === "draft" ? undefined : issuedAt, paidAt: status === "paid" ? onDay(Math.min(0, issueDay + 4 + i % 15)) : undefined,
    voidedAt: status === "void" ? onDay(issueDay + 2) : undefined, lineItems,
    taxRate, discount, ...invoiceTotals(lineItems, taxRate, discount), currency: "USD",
    notes: "Thank you for using Larkspur. Please include the invoice number with bank transfers.",
  }
})

/* Working backwards from the portfolio means the latest snapshot agrees with the live December
   subscriptions. Each month's close is its prior close plus additions and expansions less losses. */
const active = subscriptions.filter((subscription) => subscription.status === "active")
let mrr = subscriptions.reduce((sum, subscription) => sum + subscriptionMrr(subscription), 0)
export const mrrHistory: MrrMonth[] = Array.from({ length: 24 }, (_, reverseIndex) => {
  const monthIndex = 23 - reverseIndex
  const month = iso(Date.UTC(2025, monthIndex, 1))
  const newMrr = monthIndex % 5 === 2 ? 0 : 23_000 + monthIndex * 640
  const expansion = 4_000 + monthIndex * 370
  const contraction = 1_300 + (monthIndex * 294) % 5_800
  const churn = monthIndex % 3 === 0 || monthIndex === 23 ? 19_900 : 0
  const paid = invoices.filter((invoice) => invoice.paidAt?.slice(0, 7) === month.slice(0, 7))
  const row = {
    month, mrr, newMrr, expansion, contraction, churn,
    activeSubscriptions: Math.round(active.length * (0.44 + monthIndex * 0.56 / 23)),
    customersLost: churn ? 1 : 0,
    cashIn: paid.length ? paid.reduce((sum, invoice) => sum + invoice.total, 0) : mrr + (monthIndex * 19_829) % 41_000,
    cashOut: Math.round(mrr * (0.23 + (monthIndex % 4) * 0.02)),
  }
  mrr -= newMrr + expansion - contraction - churn
  return row
}).reverse()
