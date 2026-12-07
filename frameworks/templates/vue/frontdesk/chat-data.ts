import type { Channel, Conversation } from "./data"

export function isChannel(conversation: Conversation): conversation is Channel {
  return "private" in conversation
}

/** People see only the channels they belong to (private ones included) and the direct messages they're in. */
export function canViewConversation(conversation: Conversation, memberId?: string) {
  return !!memberId && conversation.memberIds.includes(memberId)
}

export function conversationPath(conversation: Conversation) {
  return `/chat/${isChannel(conversation) ? "channels" : "dm"}/${encodeURIComponent(conversation.id)}`
}
