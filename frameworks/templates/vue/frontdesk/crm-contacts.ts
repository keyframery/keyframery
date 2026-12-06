import { h } from "vue"

import type { RouteDef } from "./router"
import ContactsPage from "./crm/ContactsPage.vue"
import ContactDetailPage from "./crm/ContactDetailPage.vue"

const path = "/crm/contacts"
export const crmContactsRoutes: RouteDef[] = [
  { pattern: path, title: "Contacts", permission: "crm:read", render: () => h(ContactsPage) },
  {
    pattern: path + "/:id", title: "Contact", permission: "crm:read",
    crumbs: () => [{ label: "Contacts", to: path }, { label: "Contact" }],
    render: ({ params }) => h(ContactDetailPage, { key: params.id, id: params.id }),
  },
]
