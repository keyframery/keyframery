import { h } from "vue"

import { isChannel } from "./chat-data"
import ChatPage from "./chat/ChatPage.vue"
import type { Conversation, Member } from "./data"
import type { RouteDef } from "./router"

export const chatRoutes: RouteDef[] = [
  { pattern: "/chat", title: "Chat", permission: "chat:read", render: () => h(ChatPage) },
  {
    pattern: "/chat/channels/:id", title: "Channel", permission: "chat:read",
    crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Channel" }],
    render: ({ params }) => h(ChatPage, { id: params.id, kind: "channel" }),
  },
  {
    pattern: "/chat/dm/:id", title: "Direct message", permission: "chat:read",
    crumbs: () => [{ label: "Chat", to: "/chat" }, { label: "Direct message" }],
    render: ({ params }) => h(ChatPage, { id: params.id, kind: "dm" }),
  },
]

export function conversationName(conversation: Conversation, team: Member[], memberId?: string) {
  if (isChannel(conversation)) return conversation.name
  return team.find((person) => person.id !== memberId && conversation.memberIds.includes(person.id))?.name ?? conversation.name
}
