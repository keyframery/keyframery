import type { MailThread } from "./data"

/** A person's mailbox holds only the conversations they take part in. A real API scopes this on the server. */
export function inMailbox(thread: MailThread, email?: string) {
  return !!email && thread.participants.includes(email)
}
