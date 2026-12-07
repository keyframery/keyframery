import NoteDetail from "./note-detail.svelte"
import Notes from "./notes.svelte"
import { page, type RouteDef } from "./router.svelte"

export const notesRoutes: RouteDef[] = [
  { pattern: "/notes", title: "Notes", permission: "notes:read", render: page(Notes) },
  {
    pattern: "/notes/:id", title: "Document", permission: "notes:read",
    crumbs: () => [{ label: "Notes", to: "/notes" }, { label: "Document" }],
    render: page(NoteDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
