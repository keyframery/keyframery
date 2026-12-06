import { subscriptionMrr, type Subscription } from "./data"
import type { PeopleT } from "./people-strings"

export const subscriptionsPath = "/billing/subscriptions"
export const subscriptionPath = (id: string) => subscriptionsPath + "/" + encodeURIComponent(id)

export const subscriptionStatuses = { active: "Active", trialing: "Trialing", paused: "Paused", canceled: "Canceled" } as const
export const subscriptionIntervals = { monthly: "Monthly", yearly: "Yearly" } as const

export const portfolioMrr = (subscriptions: Subscription[]) =>
  subscriptions.reduce((sum, subscription) => sum + subscriptionMrr(subscription), 0)

export const subscriptionOptions = (values: Record<string, "Active" | "Trialing" | "Paused" | "Canceled" | "Monthly" | "Yearly">, t: PeopleT) =>
  Object.entries(values).map(([value, label]) => ({ value, label: t(label) }))
