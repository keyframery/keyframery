"use client"

import { Send } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

import { AttachmentInput, attachmentFromFile } from "./comms-attachments"
import type { Attachment } from "./data"
import { useLanguage, useT } from "./i18n"
import { icon, LabelledField } from "./kit"
import { useStore } from "./store"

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

const addresses = (text: string) => [...new Set(text.split(/[,;\s]+/).filter(Boolean).map((email) => email.toLowerCase()))]
const validAddress = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" }

export function mailText(html: string) {
  return html.replace(/<[^>]*>/g, " ").replace(/&([a-z]+|#39);/gi, (match, name: string) => entities[name.toLowerCase()] ?? match).replace(/\s+/g, " ").trim()
}

export function escapeMailText(text: string) {
  return text.replace(/[&<>]/g, (character) => character === "&" ? "&amp;" : character === "<" ? "&lt;" : "&gt;")
}

export function MailCompose({ initial, onClose, onSave }: {
  initial: ComposeMail
  onClose: () => void
  onSave: (id: string, folder?: "drafts" | "sent") => void
}) {
  const t = useT()
  const language = useLanguage()
  const { state, actions } = useStore()
  const [to, setTo] = React.useState(initial.to?.join(", ") ?? "")
  const [cc, setCc] = React.useState(initial.cc?.join(", ") ?? "")
  const [bcc, setBcc] = React.useState(initial.bcc?.join(", ") ?? "")
  const [showCopies, setShowCopies] = React.useState(Boolean(initial.cc?.length || initial.bcc?.length))
  const [subject, setSubject] = React.useState(initial.subject ?? "")
  const [body, setBody] = React.useState(initial.body ?? "")
  const [kept, setKept] = React.useState(initial.attachments ?? [])
  const [files, setFiles] = React.useState<File[]>([])
  const [errors, setErrors] = React.useState<{ to?: string; cc?: string; bcc?: string; subject?: string; body?: string; action?: string }>({})
  const [pending, setPending] = React.useState(false)
  const saving = React.useRef(false)

  async function save(draft: boolean) {
    if (saving.current) return
    const recipients = { to: addresses(to), cc: addresses(cc), bcc: addresses(bcc) }
    const next: typeof errors = {}
    for (const field of ["to", "cc", "bcc"] as const) {
      if (recipients[field].some((email) => !validAddress.test(email))) next[field] = t("Enter valid email addresses.")
    }
    if (!draft && !recipients.to.length && !recipients.cc.length && !recipients.bcc.length) next.to = t("Add at least one recipient.")
    if (!draft && !subject.trim()) next.subject = t("Add a subject.")
    if (!draft && !mailText(body) && !kept.length && !files.length && !/<img\b/i.test(body)) next.body = t("Write a message.")
    setErrors(next)
    if (Object.keys(next).length) return

    saving.current = true
    setPending(true)
    try {
      const attachments = [...kept, ...await Promise.all(files.map(attachmentFromFile))]
      const id = actions.sendMail({ ...recipients, threadId: initial.threadId, subject: subject.trim(), body, attachments, draft })
      onSave(id, draft ? "drafts" : initial.mode === "Reply" ? undefined : "sent")
    } catch {
      setErrors({ action: t("The message could not be saved. Try again.") })
      setPending(false)
      saving.current = false
    }
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next && !saving.current) onClose() }}>
      <DialogBackdrop />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto [--dialog-width:640px]">
        <form noValidate className="flex min-w-0 flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void save(false) }}>
          <DialogHeader>
            <DialogTitle>{t(initial.mode)}</DialogTitle>
            <DialogDescription>{t("Draft or send a message from your workspace address.")}</DialogDescription>
          </DialogHeader>
          <div className="flex items-end gap-2">
            <LabelledField name="to" label={t("To")} error={errors.to} className="flex-1">
              <Input dir="auto" type="text" inputMode="email" autoComplete="off" value={to} onChange={(event) => setTo(event.target.value)} placeholder={t("Separate addresses with commas.")} />
            </LabelledField>
            <Button type="button" variant="ghost" aria-expanded={showCopies} onClick={() => setShowCopies(!showCopies)}>{t("Cc")} / {t("Bcc")}</Button>
          </div>
          {showCopies && (
            <div className="grid gap-3 sm:grid-cols-2">
              <LabelledField name="cc" label={t("Cc")} error={errors.cc}><Input dir="ltr" inputMode="email" autoComplete="off" value={cc} onChange={(event) => setCc(event.target.value)} /></LabelledField>
              <LabelledField name="bcc" label={t("Bcc")} error={errors.bcc}><Input dir="ltr" inputMode="email" autoComplete="off" value={bcc} onChange={(event) => setBcc(event.target.value)} /></LabelledField>
            </div>
          )}
          <LabelledField name="subject" label={t("Subject")} error={errors.subject}>
            <Input dir="auto" value={subject} maxLength={240} readOnly={initial.mode === "Reply"} onChange={(event) => setSubject(event.target.value)} />
          </LabelledField>
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="text-[13px] font-medium">{t("Message")}</div>
            <RichTextEditor
              label={t("Message")}
              locale={language}
              dir={state.appearance.dir}
              layout="composer"
              format="html"
              defaultValue={initial.body ?? ""}
              onValueChange={(value) => { if (typeof value === "string") setBody(value) }}
              toolbar={["bold", "italic", "underline", "link", "bulletList", "orderedList"]}
              starterKit={{ heading: false }}
              counts="none"
              placeholder={t("Write a message…")}
              labels={{ emptyDocument: t("Write a message…") }}
              invalid={!!errors.body}
              describedBy={errors.body ? "mail-message-error" : undefined}
              floatingToolbar={false}
              enableSlashMenu={false}
              className="[--rich-text-editor-body-size:0.875rem] [--rich-text-editor-min-height:6rem]"
            />
            {errors.body && <p id="mail-message-error" role="alert" className="text-xs text-destructive">{errors.body}</p>}
          </div>
          {kept.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {kept.map((file) => (
                <li key={file.id} className="min-w-0 max-w-full">
                  <Button size="sm" type="button" className="max-w-full" aria-label={`${t("Remove file")}: ${file.name}`} onClick={() => setKept(kept.filter((item) => item.id !== file.id))}>
                    <span className="truncate">{file.name}</span><span aria-hidden>×</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {kept.length < 5 && <AttachmentInput files={files} onChange={setFiles} maxFiles={5 - kept.length} />}
          {errors.action && <p role="alert" className="text-xs text-destructive">{errors.action}</p>}
          <DialogFooter className="flex-wrap">
            <DialogClose disabled={pending}>{t("Cancel")}</DialogClose>
            {initial.mode !== "Reply" && <Button type="button" disabled={pending} onClick={() => void save(true)}>{t("Save draft")}</Button>}
            <Button variant="primary" type="submit" disabled={pending} data-agent-confirm={`Sends “${subject}” to ${[to, cc, bcc].filter(Boolean).join(", ")}`}>
              <Send {...icon} className="rtl:-scale-x-100" />{t("Send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
