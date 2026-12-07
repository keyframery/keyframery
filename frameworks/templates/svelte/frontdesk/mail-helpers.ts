import { Archive, Flag, Inbox, PenLine, Send, Star, Trash2 } from "@lucide/svelte"

import type { Attachment, MailFolderId, MailThread } from "./data"
import type { Message } from "./i18n"
import { mailboxFolder, sentBy } from "./mail-data"
import { useStore } from "./store.svelte"

export type ComposeMail = {
  mode: "Compose" | "Reply" | "Forward" | "Edit draft"
  threadId?: string
  to?: string[]
  cc?: string[]
  bcc?: string[]
  subject?: string
  body?: string
  attachments?: Attachment[]
}

export type RemoveMail = { ids: string[]; permanent: boolean }
export type MailOperations = {
  onMove: (ids: string[], target: Exclude<MailFolderId, "starred">) => void
  onDelete: (request: RemoveMail) => void
}

export const folderNames = {
  inbox: "Inbox", starred: "Starred", sent: "Sent", drafts: "Drafts",
  archive: "Archived", spam: "Spam", trash: "Trash",
} satisfies Record<MailFolderId, Message>

export const folderIcons = {
  inbox: Inbox, starred: Star, sent: Send, drafts: PenLine, archive: Archive, spam: Flag, trash: Trash2,
}

export function mailPath(folder: MailFolderId, label?: string, id?: string) {
  const query = new URLSearchParams()
  if (folder !== "inbox" && !label) query.set("folder", folder)
  if (label) query.set("label", label)
  const suffix = query.toString()
  const thread = id ? "/" + encodeURIComponent(id) : ""
  return "/mail" + thread + (suffix ? "?" + suffix : "")
}

export function inFolder(thread: MailThread, folder: MailFolderId, email?: string) {
  const shown = mailboxFolder(thread, email)
  if (folder === "starred") return thread.starred && shown !== "trash" && shown !== "spam"
  if (folder === "sent") return sentBy(thread, email) && shown !== "drafts" && shown !== "trash" && shown !== "spam"
  return shown === folder
}

export function useMailPeople() {
  const store = useStore()
  return (email?: string) => store.state.contacts.find((person) => person.email === email)
    ?? store.state.team.find((person) => person.email === email)
    ?? { name: email ?? "" }
}
