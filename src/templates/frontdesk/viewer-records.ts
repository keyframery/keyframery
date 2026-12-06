import type { Conversation } from "./data"
import { me, type State } from "./store"

export function viewerConversations<T extends Conversation>(state: State, conversations: T[]) {
  const viewer = me(state)
  return viewer ? conversations.filter((row) => row.memberIds.includes(viewer.id)) : []
}

export function viewerMail(state: State) {
  const viewer = me(state)
  if (!viewer) return []
  const normalized = (email: string) => email.trim().toLowerCase()
  const address = normalized(viewer.email)
  const members = new Set(state.team.map((member) => normalized(member.email)))
  return state.mailThreads.filter((thread) => {
    const original = thread.messages[0]
    if (!original) return thread.participants.some((email) => normalized(email) === address)
    // The preview stores an outgoing conversation in the sender's mailbox, even after a move.
    const sender = normalized(original.from)
    if (thread.folder === "drafts" || thread.folder === "sent" || members.has(sender)) return sender === address
    return [...original.to, ...original.cc, ...original.bcc].some((email) => normalized(email) === address)
  })
}
