import Mail from "./mail.svelte"
import { page, type RouteDef } from "./router.svelte"

export const mailRoutes: RouteDef[] = [
  { pattern: "/mail", title: "Mail", permission: "mail:read", render: page(Mail, () => ({})) },
  {
    pattern: "/mail/:id", title: "Mail thread", permission: "mail:read",
    crumbs: () => [{ label: "Mail", to: "/mail" }, { label: "Mail thread" }],
    render: page(Mail, ({ params }) => ({ id: params.id })),
  },
]
