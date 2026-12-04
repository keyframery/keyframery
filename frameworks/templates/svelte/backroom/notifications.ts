import { CircleDollarSign, PackageX, RotateCcw, ShoppingBag, Star, UserRoundPlus } from "@lucide/svelte"

import type { NotificationKind } from "./data"

export { default as Notifications } from "./notifications.svelte"

export const KIND_ICON = {
  order: ShoppingBag,
  stock: PackageX,
  refund: RotateCcw,
  payout: CircleDollarSign,
  team: UserRoundPlus,
  review: Star,
} satisfies Record<NotificationKind, typeof ShoppingBag>
