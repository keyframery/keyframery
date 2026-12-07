import { h } from "vue"

import type { RouteDef } from "./router"
import TicketDetailPage from "./support/TicketDetailPage.vue"
import TicketsPage from "./support/TicketsPage.vue"
import { path } from "./support/ticket-values"

export const ticketsRoutes: RouteDef[] = [
  { pattern: path, title: "Tickets", permission: "support:read", render: () => h(TicketsPage) },
  {
    pattern: path + "/:id", title: "Ticket", permission: "support:read",
    crumbs: () => [{ label: "Tickets", to: path }, { label: "Ticket" }],
    render: ({ params }) => h(TicketDetailPage, { key: params.id, id: params.id }),
  },
]
