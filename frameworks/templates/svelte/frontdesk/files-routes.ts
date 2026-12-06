import Files from "./files.svelte"
import FileDetail from "./files-detail.svelte"
import { page, type RouteDef } from "./router.svelte"

export const filesRoutes: RouteDef[] = [
  { pattern: "/files", title: "Files", permission: "files:read", render: page(Files, undefined, () => "workspace") },
  {
    pattern: "/files/folders/:id", title: "Folder", permission: "files:read",
    crumbs: () => [{ label: "Files", to: "/files" }, { label: "Folder" }],
    render: page(Files, ({ params }) => ({ folderId: params.id }), ({ params }) => params.id),
  },
  {
    pattern: "/files/:id", title: "File", permission: "files:read",
    crumbs: () => [{ label: "Files", to: "/files" }, { label: "File" }],
    render: page(FileDetail, ({ params }) => ({ id: params.id }), ({ params }) => params.id),
  },
]
