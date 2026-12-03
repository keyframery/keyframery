import { CircleDollarSign, PackageX, RotateCcw, ShoppingBag, Star, UserRoundPlus } from "@lucide/vue"
import type { Component } from "vue"

import type { NotificationKind } from "./data"

export { default as Notifications } from "./Notifications.vue"

export const KIND_ICON = {
  order: ShoppingBag,
  stock: PackageX,
  refund: RotateCcw,
  payout: CircleDollarSign,
  team: UserRoundPlus,
  review: Star,
} satisfies Record<NotificationKind, Component>
