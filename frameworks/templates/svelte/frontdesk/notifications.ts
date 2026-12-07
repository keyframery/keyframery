/* The bell in the header: a popover of what happened in the workspace, newest first, with the unread
   ones marked, and "Mark all read". A notification that points at a page opens it. */
import { BriefcaseBusiness, CalendarDays, CircleDollarSign, ListChecks, Mail, Ticket, UserRoundPlus } from "@lucide/svelte"

import type { NotificationKind } from "./data"

export { default as Notifications } from "./notifications.svelte"
export { default as NotificationsPage } from "./notifications-page.svelte"

export const KIND_ICON = {
  deal: BriefcaseBusiness,
  ticket: Ticket,
  invoice: CircleDollarSign,
  team: UserRoundPlus,
  task: ListChecks,
  mail: Mail,
  calendar: CalendarDays,
} satisfies Record<NotificationKind, typeof Ticket>
