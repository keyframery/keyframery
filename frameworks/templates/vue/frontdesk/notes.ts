import { h } from "vue"

import NotesPage from "./notes/NotesPage.vue"
import NotePage from "./notes/NotePage.vue"
import type { RouteDef } from "./router"

export const notePath = (id: string) => `/notes/${encodeURIComponent(id)}`

export const notesRoutes: RouteDef[] = [
  { pattern: "/notes", title: "Notes", permission: "notes:read", render: () => h(NotesPage) },
  {
    pattern: "/notes/:id", title: "Document", permission: "notes:read",
    crumbs: () => [{ label: "Notes", to: "/notes" }, { label: "Document" }],
    render: ({ params }) => h(NotePage, { key: params.id, id: params.id }),
  },
]
