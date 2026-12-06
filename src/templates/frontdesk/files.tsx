"use client"

import { placeholder, records } from "./placeholder"

export const filesRoutes = [
  placeholder("/files/folders/:id", "Folder", { permission: "files:read" }),
  ...records("/files", "Files", "File", "files:read"),
]
