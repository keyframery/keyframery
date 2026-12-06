import { Archive, AudioLines, FileText, ImageIcon, Video } from "@lucide/svelte"

export const folderPath = (id: string) => `/files/folders/${encodeURIComponent(id)}`
export const filePath = (id: string) => `/files/${encodeURIComponent(id)}`

export type FileOperation = "rename" | "move" | "share" | "delete"

export function mimeInfo(type: string) {
  if (type.startsWith("image/")) return { Glyph: ImageIcon, label: "Image", color: "var(--chart-4)" } as const
  if (type.startsWith("video/")) return { Glyph: Video, label: "Video", color: "var(--chart-3)" } as const
  if (type.startsWith("audio/")) return { Glyph: AudioLines, label: "Audio", color: "var(--chart-2)" } as const
  if (type.includes("zip")) return { Glyph: Archive, label: "Archive", color: "var(--chart-5)" } as const
  return { Glyph: FileText, label: "Document", color: "var(--chart-1)" } as const
}
