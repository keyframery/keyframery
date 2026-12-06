"use client"

import { placeholder } from "./placeholder"

export const chatRoutes = [
  placeholder("/chat", "Chat", { permission: "chat:read" }),
  placeholder("/chat/channels/:id", "Channel", { permission: "chat:read" }),
  placeholder("/chat/dm/:id", "Direct message", { permission: "chat:read" }),
]
