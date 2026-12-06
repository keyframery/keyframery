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

import { asciiDigits } from "./crm-values"
import { NOW, iso, type Company } from "./data"
import { localeForLanguage } from "./format"
import { translate, useT, type Language, type Message } from "./i18n"
import { Choice, LabelledField } from "./kit"
import { me, useStore } from "./store"

export const companyStatuses = {
  customer: "Customer", prospect: "Prospect", former: "Former",
} as const satisfies Record<Company["status"], Message>

/** The specialty choice that reveals a field for a new one. */
const OTHER = "__other"

type CompanyFields = {
  name: string
  domain: string
  industry: string
  newIndustry: string
  status: Company["status"]
  size: string
  ownerId: string
  line1: string
  city: string
  region: string
  postcode: string
  country: string
  description: string
}

function fieldsFor(company: Company | undefined, ownerId: string, language: Language): CompanyFields {
  return {
    name: company?.name ?? "",
    domain: company?.domain ?? "",
    industry: company?.industry ?? "",
    newIndustry: "",
    status: company?.status ?? "prospect",
    size: company && company.size > 0 ? new Intl.NumberFormat(localeForLanguage(language), { useGrouping: false }).format(company.size) : "",
    ownerId: company?.ownerId ?? ownerId,
    line1: company?.address.line1 ?? "",
    city: company?.address.city ?? "",
    region: company?.address.region ?? "",
    postcode: company?.address.postcode ?? "",
    country: company?.address.country ?? "United States",
    description: company?.description ?? "",
  }
}

/** "https://www.Birchline.health/" → "birchline.health" */
const domainOf = (value: string) => value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")

export function CompanySheet({ company, open, onClose, onCreate }: {
  company?: Company
  open: boolean
  onClose: () => void
  onCreate?: (company: Company) => void
}) {
  const { state, actions } = useStore()
  const t = useT()
  const defaultOwner = me(state)?.id ?? ""
  const [form, setForm] = React.useState(() => fieldsFor(company, defaultOwner, t.language))
  const specialties = React.useMemo(() => [...new Set(state.companies.map((row) => row.industry).filter(Boolean))].sort(), [state.companies])
  const [errors, setErrors] = React.useState<Partial<Record<"name" | "domain" | "industry" | "size" | "ownerId" | "submit", string>>>({})

  React.useEffect(() => {
    if (!open) return
    setForm(fieldsFor(company, defaultOwner, t.language))
    setErrors({})
  }, [open, company, defaultOwner, t.language])

  const update = <K extends keyof CompanyFields>(key: K, value: CompanyFields[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => ({ ...previous, [key === "newIndustry" ? "industry" : key]: undefined, submit: undefined }))
  }

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = form.name.trim()
    const domain = domainOf(form.domain)
    const sizeText = asciiDigits(form.size).trim()
    const size = Number(sizeText)
    const industry = (form.industry === OTHER ? form.newIndustry : form.industry).trim()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter the company's name.")
    else if (state.companies.some((row) => row.id !== company?.id && row.name.trim().toLowerCase() === name.toLowerCase())) {
      next.name = t("A company with this name already exists.")
    }
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(domain)) next.domain = t("Enter a website domain, like birchline.health.")
    else if (state.companies.some((row) => row.id !== company?.id && row.domain.toLowerCase() === domain)) {
      next.domain = t("Another company uses this domain.")
    }
    if (!industry) next.industry = t(form.industry === OTHER ? "Enter the new specialty." : "Choose a specialty.")
    if (!/^\d*$/.test(sizeText) || !Number.isSafeInteger(size)) next.size = t("Enter a whole number of people.")
    if (!state.team.some((member) => member.id === form.ownerId)) next.ownerId = t("Choose a company owner.")
    setErrors(next)
    if (Object.keys(next).length) return

    const fields = {
      name,
      domain,
      // A new specialty reuses an existing one's spelling when only the case differs.
      industry: specialties.find((value) => value.toLowerCase() === industry.toLowerCase()) ?? industry,
      status: form.status,
      size,
      ownerId: form.ownerId,
      address: {
        line1: form.line1.trim(),
        city: form.city.trim(),
        region: form.region.trim() || undefined,
        postcode: form.postcode.trim(),
        country: form.country.trim(),
      },
      description: form.description.trim(),
    }
    try {
      if (company) {
        actions.updateCompany(company.id, fields)
        onClose()
      } else {
        const created = actions.createCompany({ ...fields, createdAt: iso(Math.max(Date.now(), NOW)) })
        onClose()
        onCreate?.(created)
      }
    } catch (error) {
      setErrors({ submit: error instanceof Error ? error.message : t("The company could not be saved.") })
    }
  }

  const heading = t(company ? "Edit company" : "Add company")
  const owners = state.team.filter((member) => member.status === "active" || member.id === form.ownerId)

  return (
    <Drawer open={open} onOpenChange={(next) => { if (!next) onClose() }} side="end">
      <DrawerBackdrop />
      <DrawerContent aria-label={heading} className="[--drawer-width:440px]">
        <form onSubmit={save} noValidate className="flex h-full min-h-0 flex-col">
          <DrawerHeader className="px-5 pt-6 sm:px-6">
            <DrawerTitle>{heading}</DrawerTitle>
            <DrawerDescription>{company ? company.name : t("Add a clinic or care network you sell to.")}</DrawerDescription>
          </DrawerHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" label={t("Company name")} error={errors.name}>
              <Input value={form.name} onChange={(event) => update("name", event.target.value)} autoComplete="organization" required autoFocus />
            </LabelledField>
            <LabelledField name="domain" label={t("Website")} error={errors.domain}>
              <Input value={form.domain} onChange={(event) => update("domain", event.target.value)} inputMode="url" placeholder="birchline.health"
                autoComplete="url" dir="ltr" className="text-start" required />
            </LabelledField>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Specialty")} error={form.industry === OTHER ? undefined : errors.industry}>
                <Choice label={t("Specialty")} value={form.industry || null} placeholder={t("Choose a specialty")} onChange={(value) => update("industry", value)}
                  options={[...specialties.map((value) => ({ value, label: translate(t.language, value) })), { value: OTHER, label: t("Other…") }]} />
              </LabelledField>
              <LabelledField label={t("Status")}>
                <Choice label={t("Status")} value={form.status} onChange={(value) => update("status", value as Company["status"])}
                  options={Object.entries(companyStatuses).map(([value, label]) => ({ value, label: t(label) }))} />
              </LabelledField>
            </div>
            {form.industry === OTHER && (
              <LabelledField name="newIndustry" label={t("New specialty")} error={errors.industry}>
                <Input value={form.newIndustry} onChange={(event) => update("newIndustry", event.target.value)} autoFocus />
              </LabelledField>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField label={t("Owner")} error={errors.ownerId}>
                <Choice label={t("Owner")} value={form.ownerId || null} onChange={(value) => update("ownerId", value)}
                  options={owners.map((member) => ({ value: member.id, label: member.name }))} />
              </LabelledField>
              <LabelledField name="size" label={t("Team size")} error={errors.size}>
                <Input value={form.size} onChange={(event) => update("size", event.target.value)} inputMode="numeric" dir="ltr" className="text-start" placeholder={t("Optional")} />
              </LabelledField>
            </div>
            <LabelledField name="line1" label={t("Street address")}>
              <Input value={form.line1} onChange={(event) => update("line1", event.target.value)} autoComplete="address-line1" />
            </LabelledField>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField name="city" label={t("City")}>
                <Input value={form.city} onChange={(event) => update("city", event.target.value)} autoComplete="address-level2" />
              </LabelledField>
              <LabelledField name="region" label={t("State or region")}>
                <Input value={form.region} onChange={(event) => update("region", event.target.value)} autoComplete="address-level1" />
              </LabelledField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <LabelledField name="postcode" label={t("Postcode")}>
                <Input value={form.postcode} onChange={(event) => update("postcode", event.target.value)} autoComplete="postal-code" dir="ltr" className="text-start" />
              </LabelledField>
              <LabelledField name="country" label={t("Country")}>
                <Input value={form.country} onChange={(event) => update("country", event.target.value)} autoComplete="country-name" />
              </LabelledField>
            </div>
            <LabelledField name="description" label={t("About the company")}>
              <Textarea value={form.description} onChange={(event) => update("description", event.target.value)} rows={3} />
            </LabelledField>
            {errors.submit && <p role="alert" className="text-[13px] text-destructive">{errors.submit}</p>}
          </div>
          <DrawerFooter className="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
            <Button type="submit" variant="primary">{company ? t("Save changes") : t("Add company")}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}
