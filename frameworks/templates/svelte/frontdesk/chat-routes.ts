import Chat from "./chat.svelte"
import { page, type RouteDef } from "./router.svelte"

export const chatRoutes: RouteDef[] = [
  { pattern: "/chat", title: "Chat", permission: "chat:read", render: page(Chat, () => ({})) },
  {
    pattern: "/chat/channels/:id", title: "Channel", permission: "chat:read",
    crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Channel" }],
    render: page(Chat, ({ params }) => ({ id: params.id, kind: "channel" as const })),
  },
  {
    pattern: "/chat/dm/:id", title: "Direct message", permission: "chat:read",
    crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Direct message" }],
    render: page(Chat, ({ params }) => ({ id: params.id, kind: "dm" as const })),
  },
]
