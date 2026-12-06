/* The bell in the header: a popover of what happened in the store, newest first, with the unread
   ones marked, and "Mark all read". A notification that points at a page opens it. */
import { Bell, BriefcaseBusiness, CalendarDays, CircleDollarSign, ListChecks, Mail, Ticket, UserRoundPlus } from "@lucide/vue"

import type { NotificationKind } from "./data"

export { default as Notifications } from "./notifications/Notifications.vue"
export { default as NotificationsPage } from "./notifications/NotificationsPage.vue"

export const KIND_ICON: Record<NotificationKind, typeof Bell> = {
  deal: BriefcaseBusiness,
  ticket: Ticket,
  invoice: CircleDollarSign,
  team: UserRoundPlus,
  task: ListChecks,
  mail: Mail,
  calendar: CalendarDays,
}
