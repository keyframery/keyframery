import type { Attachment } from "./data"

export { default as MailCompose } from "./mail/MailCompose.vue"
export { mailText } from "./mail-data"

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

export function escapeMailText(text: string) {
  return text.replace(/[&<>]/g, (character) => character === "&" ? "&amp;" : character === "<" ? "&lt;" : "&gt;")
}
