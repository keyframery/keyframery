import { Archive, AudioLines, FileText, ImageIcon, Video } from "@lucide/vue"
import { h } from "vue"

import type { Folder, WorkspaceFile } from "./data"
import FileBrowser from "./files/FileBrowser.vue"
import FilePage from "./files/FilePage.vue"
import type { RouteDef } from "./router"

export type FileRow = { kind: "folder"; item: Folder } | { kind: "file"; item: WorkspaceFile }

export const folderPath = (id: string) => `/files/folders/${encodeURIComponent(id)}`
export const filePath = (id: string) => `/files/${encodeURIComponent(id)}`

export function mimeInfo(type: string) {
  if (type.startsWith("image/")) return { glyph: ImageIcon, label: "Image", color: "var(--chart-4)" } as const
  if (type.startsWith("video/")) return { glyph: Video, label: "Video", color: "var(--chart-3)" } as const
  if (type.startsWith("audio/")) return { glyph: AudioLines, label: "Audio", color: "var(--chart-2)" } as const
  if (type.includes("zip")) return { glyph: Archive, label: "Archive", color: "var(--chart-5)" } as const
  return { glyph: FileText, label: "Document", color: "var(--chart-1)" } as const
}

export const filesRoutes: RouteDef[] = [
  { pattern: "/files", title: "Files", permission: "files:read", render: () => h(FileBrowser, { key: "workspace" }) },
  {
    pattern: "/files/folders/:id", title: "Folder", permission: "files:read",
    crumbs: () => [{ label: "Files", to: "/files" }, { label: "Folder" }],
    render: ({ params }) => h(FileBrowser, { key: params.id, folderId: params.id }),
  },
  {
    pattern: "/files/:id", title: "File", permission: "files:read",
    crumbs: () => [{ label: "Files", to: "/files" }, { label: "File" }],
    render: ({ params }) => h(FilePage, { key: params.id, id: params.id }),
  },
]
