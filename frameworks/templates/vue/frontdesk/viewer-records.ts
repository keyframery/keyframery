import { canViewConversation } from "./chat-data"
import type { Conversation } from "./data"
import { inMailbox } from "./mail-data"
import { me, type State } from "./store"

/** Chat the viewer may see: only conversations they are a member of, private ones included. */
export function viewerConversations<T extends Conversation>(state: State, conversations: T[]) {
  const id = me(state)?.id
  return conversations.filter((row) => canViewConversation(row, id))
}

/** The viewer's own mailbox (drafts only for their author). One rule, shared by the Mail page, ⌘K and badges. */
export function viewerMail(state: State) {
  const email = me(state)?.email
  return state.mailThreads.filter((thread) => inMailbox(thread, email))
}
