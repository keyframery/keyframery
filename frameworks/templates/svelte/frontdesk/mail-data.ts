import type { MailFolderId, MailMessage, MailThread } from "./data"

// The demo store keeps one shared copy of each thread, so its folder, star, labels and unread state are shared by
// everyone in it. A real API keeps folder, star and unread per person and scopes every query on the server.

/** A person's mailbox holds the conversations they take part in. A draft belongs to its author alone. */
export function inMailbox(thread: MailThread, email?: string) {
  if (!email || !thread.participants.includes(email)) return false
  return thread.folder !== "drafts" || thread.messages[0]?.from === email
}

/** True when this person wrote at least one message in the thread. */
export function sentBy(thread: MailThread, email?: string) {
  return !!email && thread.messages.some((message) => message.from === email)
}

/** The folder this person sees the thread in. Mail someone else sent you arrives in your Inbox. */
export function mailboxFolder(thread: MailThread, email?: string): Exclude<MailFolderId, "starred"> {
  return thread.folder === "sent" && !sentBy(thread, email) ? "inbox" : thread.folder
}

/** Addresses this person may see on a message: Bcc only on messages they sent. */
export function visibleAddresses(message: MailMessage, email?: string) {
  return [message.from, ...message.to, ...message.cc, ...(message.from === email ? message.bcc : [])]
}

/** The other side of the conversation for this person, never taken from someone else's Bcc. */
export function counterpart(thread: MailThread, email?: string) {
  const incoming = [...thread.messages].reverse().find((message) => message.from !== email)
  if (incoming) return incoming.from
  const first = thread.messages[0]
  return first ? visibleAddresses(first, email).find((address) => address !== email) : undefined
}

const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }

/** Decodes the named and numeric HTML entities the editor writes (&amp;, &#39;, &#x27;, &#8217;). */
export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] !== "#") return named[name.toLowerCase()] ?? match
    const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
  })
}

export function mailText(html: string) {
  return decodeEntities(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
}
