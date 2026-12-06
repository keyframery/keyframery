"use client"

import { withSource } from "@ui-sdk/react/observe"
import { CheckCircle2, MessageCircle } from "lucide-react"
import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { currentAgentSource } from "./agent"
import { isEmail } from "./auth-service"
import { useT } from "./i18n"
import { icon, LabelledField } from "./kit"
import { useStore } from "./store"

const emptyRequest = { name: "", email: "", subject: "", message: "" }

export function ContactSupport({ publicPage = false }: { publicPage?: boolean }) {
  const t = useT()
  const { actions } = useStore()
  const [draft, setDraft] = useState(emptyRequest)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof emptyRequest, string>>>({})
  const [failure, setFailure] = useState(false)
  const [reference, setReference] = useState("")

  function change(field: keyof typeof emptyRequest, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setFailure(false)
  }

  function reset() {
    setDraft(emptyRequest)
    setErrors({})
    setFailure(false)
    setReference("")
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!draft.name.trim()) next.name = t("Enter your name.")
    if (!isEmail(draft.email)) next.email = t("Enter a valid email address.")
    if (!draft.subject.trim()) next.subject = t("Enter a subject.")
    if (!draft.message.trim()) next.message = t("Describe your question.")
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      const request = withSource(currentAgentSource(), () => actions.sendSupportRequest({ ...draft, source: publicPage ? "public" : "admin" }))
      setReference(request.id.slice(-8).toUpperCase())
      setDraft(emptyRequest)
    } catch {
      setFailure(true)
    }
  }

  return (
    <Dialog onOpenChange={(open) => { if (!open && reference) reset() }}>
      <DialogTrigger className="h-9">
        <MessageCircle {...icon} />{t("Contact support")}
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t(reference ? "Request received" : "Contact support")}</DialogTitle>
          <DialogDescription>{t(reference ? "Your request was saved for this demo session." : "Describe the issue without including patient information.")}</DialogDescription>
        </DialogHeader>
        {reference ? (
          <>
            <p role="status" className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
              <CheckCircle2 {...icon} />{t("Request reference")} <bdi className="font-mono">{reference}</bdi>
            </p>
            <DialogFooter>
              <Button onClick={reset}>{t("Send another request")}</Button>
              <DialogClose variant="primary">{t("Close")}</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Your name")} error={errors.name}>
                <Input required autoComplete="name" maxLength={100} value={draft.name} onChange={(event) => change("name", event.target.value)} />
              </LabelledField>
              <LabelledField label={t("Work email")} error={errors.email}>
                <Input required dir="ltr" type="email" autoComplete="email" maxLength={254} value={draft.email} onChange={(event) => change("email", event.target.value)} />
              </LabelledField>
            </div>
            <LabelledField label={t("Subject")} error={errors.subject}>
              <Input required dir="auto" maxLength={120} value={draft.subject} onChange={(event) => change("subject", event.target.value)} />
            </LabelledField>
            <LabelledField label={t("How can we help?")} error={errors.message}>
              <Textarea required dir="auto" rows={4} maxLength={2000} value={draft.message} onChange={(event) => change("message", event.target.value)} />
            </LabelledField>
            {failure && <p role="alert" className="text-sm text-destructive">{t("The request could not be saved. Try again.")}</p>}
            <DialogFooter>
              <DialogClose>{t("Cancel")}</DialogClose>
              <Button type="submit" variant="primary" data-agent-confirm="Submits the contact details and message to support.">{t("Send request")}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
