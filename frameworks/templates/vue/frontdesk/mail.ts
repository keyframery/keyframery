import { Archive, Flag, Inbox, PenLine, Send, Star, Trash2 } from "@lucide/vue"
import { h } from "vue"

import type { MailFolderId, MailThread } from "./data"
import type { Message } from "./i18n"
import { mailboxFolder, sentBy } from "./mail-data"
import MailPage from "./mail/MailPage.vue"
import type { RouteDef } from "./router"
import { useStore } from "./store"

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
  return `/mail${id ? `/${encodeURIComponent(id)}` : ""}${suffix ? `?${suffix}` : ""}`
}

export function inFolder(thread: MailThread, folder: MailFolderId, email: string | undefined) {
  const shown = mailboxFolder(thread, email)
  if (folder === "starred") return thread.starred && shown !== "trash" && shown !== "spam"
  if (folder === "sent") return sentBy(thread, email) && shown !== "drafts" && shown !== "trash" && shown !== "spam"
  return shown === folder
}

export function useMailPeople() {
  const { state } = useStore()
  return (email?: string) => state.contacts.find((person) => person.email === email)
    ?? state.team.find((person) => person.email === email)
    ?? { name: email ?? "" }
}

export type MailDestination = Exclude<MailFolderId, "starred">
export type MailRemoval = { ids: string[]; permanent: boolean }

export const mailRoutes: RouteDef[] = [
  { pattern: "/mail", title: "Mail", permission: "mail:read", render: () => h(MailPage) },
  {
    pattern: "/mail/:id", title: "Mail thread", permission: "mail:read",
    crumbs: () => [{ label: "Mail", to: "/mail" }, { label: "Mail thread" }],
    render: ({ params }) => h(MailPage, { id: params.id }),
  },
]
