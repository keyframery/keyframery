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

import { NOW, iso, type Lead } from "./data"
import { useT, type Message } from "./i18n"
import { Choice, LabelledField } from "./kit"
import { me, useStore } from "./store"

export const leadStatuses = {
  new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", unqualified: "Unqualified",
} as const satisfies Record<Lead["status"], Message>
export const leadSources = {
  website: "Website", referral: "Referral", outbound: "Outbound", event: "Event",
} as const satisfies Record<Lead["source"], Message>

const blank = (ownerId: string) => ({
  name: "", email: "", title: "", company: "", source: "website" as Lead["source"], ownerId, notes: "",
})

/** Adds an inquiry to the leads list. It starts as New; qualify and convert it from the list or its page. */
export function LeadSheet({ open, onClose, onCreate }: {
  open: boolean
  onClose: () => void
  onCreate?: (lead: Lead) => void
}) {
  const { state, actions } = useStore()
  const t = useT()
  const defaultOwner = me(state)?.id ?? ""
  const [form, setForm] = React.useState(() => blank(defaultOwner))
  const [errors, setErrors] = React.useState<Partial<Record<"name" | "email" | "company" | "ownerId" | "submit", string>>>({})

  React.useEffect(() => {
    if (!open) return
    setForm(blank(defaultOwner))
    setErrors({})
  }, [open, defaultOwner])

  const update = <K extends keyof ReturnType<typeof blank>>(key: K, value: ReturnType<typeof blank>[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key]: undefined, submit: undefined }))
  }

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const company = form.company.trim()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter the lead's name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (state.leads.some((row) => row.status !== "converted" && row.email.toLowerCase() === email)) {
      next.email = t("An open lead already uses this email.")
    }
    if (!company) next.company = t("Enter the clinic or company name.")
    if (!state.team.some((member) => member.id === form.ownerId)) next.ownerId = t("Choose a lead owner.")
    setErrors(next)
    if (Object.keys(next).length) return

    // Link the inquiry to a company already in the CRM when the name matches.
    const known = state.companies.find((row) => row.name.trim().toLowerCase() === company.toLowerCase())
    try {
      const created = actions.createLead({
        name, email, company: known?.name ?? company, companyId: known?.id, title: form.title.trim(),
        source: form.source, status: "new", ownerId: form.ownerId, notes: form.notes.trim(),
        createdAt: iso(Math.max(Date.now(), NOW)),
      })
      onClose()
      onCreate?.(created)
    } catch (error) {
      setErrors({ submit: error instanceof Error ? error.message : t("The lead could not be saved.") })
    }
  }

  const heading = t("Add lead")
  const owners = state.team.filter((member) => member.status === "active" || member.id === form.ownerId)

  return (
    <Drawer open={open} onOpenChange={(next) => { if (!next) onClose() }} side="end">
      <DrawerBackdrop />
      <DrawerContent aria-label={heading} className="[--drawer-width:440px]">
        <form onSubmit={save} noValidate className="flex h-full min-h-0 flex-col">
          <DrawerHeader className="px-5 pt-6 sm:px-6">
            <DrawerTitle>{heading}</DrawerTitle>
            <DrawerDescription>{t("Record an inquiry from a clinic that may buy.")}</DrawerDescription>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" label={t("Full name")} error={errors.name}>
              <Input value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="name" required autoFocus />
            </LabelledField>
            <LabelledField name="email" label={t("Email")} error={errors.email}>
              <Input value={form.email} onChange={(event) => update("email", event.target.value)} type="email" autoComplete="email" dir="ltr" className="text-start" required />
            </LabelledField>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField name="company" label={t("Company")} error={errors.company}>
                <Input value={form.company} onChange={(event) => update("company", event.target.value)} autoComplete="organization" required />
              </LabelledField>
              <LabelledField name="title" label={t("Job title")}>
                <Input value={form.title} onChange={(event) => update("title", event.target.value)} autoComplete="organization-title" />
              </LabelledField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Source")}>
                <Choice label={t("Source")} value={form.source} onChange={(value) => update("source", value as Lead["source"])}
                  options={Object.entries(leadSources).map(([value, label]) => ({ value, label: t(label) }))} />
              </LabelledField>
              <LabelledField label={t("Owner")} error={errors.ownerId}>
                <Choice label={t("Owner")} value={form.ownerId || null} onChange={(value) => update("ownerId", value)}
                  options={owners.map((member) => ({ value: member.id, label: member.name }))} />
              </LabelledField>
            </div>
            <LabelledField name="notes" label={t("Notes")}>
              <Textarea value={form.notes} onChange={(event) => update("notes", event.target.value)} rows={4} placeholder={t("What did they ask about?")} />
            </LabelledField>
            {errors.submit && <p role="alert" className="text-[13px] text-destructive">{errors.submit}</p>}
          </div>
          <DrawerFooter className="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary">{t("Add lead")}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}
