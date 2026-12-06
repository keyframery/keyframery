"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { NOW, iso, type Contact } from "./data"
import { useT } from "./i18n"
import { Choice, LabelledField } from "./kit"
import { me, useStore } from "./store"

type ContactFields = {
  name: string
  email: string
  title: string
  phone: string
  companyId: string
  ownerId: string
  tags: string
  notes: string
}

function fieldsFor(contact: Contact | undefined, ownerId: string): ContactFields {
  return {
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    title: contact?.title ?? "",
    phone: contact?.phone ?? "",
    companyId: contact?.companyId ?? "none",
    ownerId: contact?.ownerId ?? ownerId,
    tags: contact?.tags.join(", ") ?? "",
    notes: contact?.notes ?? "",
  }
}

export function ContactSheet({ contact, open, onClose, onCreate }: {
  contact?: Contact
  open: boolean
  onClose: () => void
  onCreate?: (contact: Contact) => void
}) {
  const { state, actions } = useStore()
  const t = useT()
  const defaultOwner = me(state)?.id ?? ""
  const [form, setForm] = React.useState(() => fieldsFor(contact, defaultOwner))
  const [errors, setErrors] = React.useState<{ name?: string; email?: string; ownerId?: string; submit?: string }>({})

  React.useEffect(() => {
    if (!open) return
    setForm(fieldsFor(contact, defaultOwner))
    setErrors({})
  }, [open, contact, defaultOwner])

  const update = (key: keyof ContactFields, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined, submit: undefined }))
  }

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter the contact's name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (state.contacts.some((row) => row.id !== contact?.id && row.email.toLowerCase() === email)) {
      next.email = t("A contact with this email already exists.")
    }
    if (!state.team.some((member) => member.id === form.ownerId)) next.ownerId = t("Choose a contact owner.")
    setErrors(next)
    if (Object.keys(next).length) return

    const fields = {
      name,
      email,
      title: form.title.trim(),
      phone: form.phone.trim() || undefined,
      companyId: form.companyId === "none" ? undefined : form.companyId,
      ownerId: form.ownerId,
      tags: [...new Set(form.tags.split(",").map((tag) => tag.trim()).filter(Boolean))],
      notes: form.notes.trim(),
    }
    try {
      if (contact) {
        actions.updateContact(contact.id, fields)
        onClose()
      } else {
        const created = actions.createContact({ ...fields, status: "active", createdAt: iso(Math.max(Date.now(), NOW)) })
        onClose()
        onCreate?.(created)
      }
    } catch (error) {
      setErrors({ submit: error instanceof Error ? error.message : t("The contact could not be saved.") })
    }
  }

  const heading = t(contact ? "Edit contact" : "Add contact")
  const owners = state.team.filter((member) => member.status === "active" || member.id === form.ownerId)

  return (
    <Drawer open={open} onOpenChange={(next) => { if (!next) onClose() }} side="end">
      <DrawerBackdrop />
      <DrawerContent aria-label={heading} className="[--drawer-width:440px]">
        <form onSubmit={save} noValidate className="flex h-full min-h-0 flex-col">
          <DrawerHeader className="px-5 pt-6 sm:px-6">
            <DrawerTitle>{heading}</DrawerTitle>
            <DrawerDescription>{contact ? contact.name : t("Add someone you work with at a clinic.")}</DrawerDescription>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" label={t("Full name")} error={errors.name}>
              <Input value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="name" required autoFocus />
            </LabelledField>
            <LabelledField name="email" label={t("Email")} error={errors.email}>
              <Input value={form.email} onChange={(event) => update("email", event.target.value)} type="email" autoComplete="email" dir="ltr" className="text-start" required />
            </LabelledField>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField name="title" label={t("Job title")}>
                <Input value={form.title} onChange={(event) => update("title", event.target.value)} autoComplete="organization-title" />
              </LabelledField>
              <LabelledField name="phone" label={t("Phone")}>
                <Input value={form.phone} onChange={(event) => update("phone", event.target.value)} type="tel" autoComplete="tel" dir="ltr" className="text-start" />
              </LabelledField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Company")}>
                <Choice label={t("Company")} value={form.companyId} onChange={(value) => update("companyId", value)}
                  options={[{ value: "none", label: t("No company") }, ...state.companies.map((row) => ({ value: row.id, label: row.name }))]} />
              </LabelledField>
              <LabelledField label={t("Owner")} error={errors.ownerId}>
                <Choice label={t("Owner")} value={form.ownerId || null} onChange={(value) => update("ownerId", value)}
                  options={owners.map((member) => ({ value: member.id, label: member.name }))} />
              </LabelledField>
            </div>
            <LabelledField name="tags" label={t("Tags")} hint={t("Separate tags with commas.")}>
              <Input value={form.tags} onChange={(event) => update("tags", event.target.value)} />
            </LabelledField>
            <LabelledField name="notes" label={t("Notes")}>
              <Textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} rows={3} />
            </LabelledField>
            {errors.submit && <p role="alert" className="text-[13px] text-destructive">{errors.submit}</p>}
          </div>
          <DrawerFooter className="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary">{contact ? t("Save changes") : t("Add contact")}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}
