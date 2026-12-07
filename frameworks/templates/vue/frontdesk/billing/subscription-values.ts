import { subscriptionMrr, type Subscription } from "../data"
import type { PeopleT } from "../people-strings"

export const listPath = "/billing/subscriptions"
export const statuses = { active: "Active", trialing: "Trialing", paused: "Paused", canceled: "Canceled" } as const
export const intervals = { monthly: "Monthly", yearly: "Yearly" } as const
export const filterKeys = ["status", "plan", "interval"] as const
export const pageSizes = [10, 20, 50]

export const portfolioMrr = (subscriptions: Subscription[]) =>
  subscriptions.reduce((sum, subscription) => sum + subscriptionMrr(subscription), 0)

export const filterOptions = (values: Record<string, (typeof statuses)[keyof typeof statuses] | (typeof intervals)[keyof typeof intervals]>, t: PeopleT) =>
  Object.entries(values).map(([value, label]) => ({ value, label: t(label) }))
