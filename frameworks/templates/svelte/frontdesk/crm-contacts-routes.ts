import ContactDetailPage from "./crm-contact-detail.svelte"
import ContactsPage, { contactsPath } from "./crm-contacts.svelte"
import { page, type RouteDef } from "./router.svelte"

export const crmContactsRoutes: RouteDef[] = [
  { pattern: contactsPath, title: "Contacts", permission: "crm:read", render: page(ContactsPage) },
  {
    pattern: `${contactsPath}/:id`, title: "Contact", permission: "crm:read",
    crumbs: () => [{ label: "Contacts", to: contactsPath }, { label: "Contact" }],
    render: page(ContactDetailPage, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
