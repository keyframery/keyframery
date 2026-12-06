import { page, type RouteDef } from "./router.svelte"
import TicketDetailPage from "./ticket-detail-page.svelte"
import TicketsPage from "./tickets.svelte"
import { ticketsPath } from "./tickets-kit.svelte"

export const ticketsRoutes: RouteDef[] = [
  { pattern: ticketsPath, title: "Tickets", permission: "support:read", render: page(TicketsPage) },
  {
    pattern: `${ticketsPath}/:id`, title: "Ticket", permission: "support:read",
    crumbs: () => [{ label: "Tickets", to: ticketsPath }, { label: "Ticket" }],
    render: page(TicketDetailPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
