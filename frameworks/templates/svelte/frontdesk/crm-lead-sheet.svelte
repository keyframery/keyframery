<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import {
    Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle,
  } from "$lib/components/keyframery/drawer"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { leadSources } from "./crm-lead-fields"
  import { NOW, iso, type Lead } from "./data"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate?: (lead: Lead) => void } = $props()
  const store = useStore()
  const t = useT()
  const blank = (ownerId: string) => ({
    name: "", email: "", title: "", company: "", source: "website" as Lead["source"], ownerId, notes: "",
  })
  type Form = ReturnType<typeof blank>
  type Errors = Partial<Record<keyof Form | "submit", string>>
  let defaultOwner = $derived(me(store.state)?.id ?? "")
  let form = $state<Form>(untrack(() => blank(defaultOwner)))
  let errors = $state<Errors>({})
  let heading = $derived(t("Add lead"))
  let owners = $derived(store.state.team.filter((member) => member.status === "active" || member.id === form.ownerId))

  $effect(() => {
    if (!open) return
    form = blank(defaultOwner)
    errors = {}
  })

  function update<K extends keyof Form>(key: K, value: Form[K]) {
    form[key] = value
    errors[key] = undefined
    errors.submit = undefined
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const company = form.company.trim()
    const next: Errors = {}
    if (!name) next.name = t("Enter the lead's name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (store.state.leads.some((row) => row.status !== "converted" && row.email.toLowerCase() === email)) {
      next.email = t("An open lead already uses this email.")
    }
    if (!company) next.company = t("Enter the clinic or company name.")
    if (!store.state.team.some((member) => member.id === form.ownerId)) next.ownerId = t("Choose a lead owner.")
    errors = next
    if (Object.keys(next).length) return

    const known = store.state.companies.find((row) => row.name.trim().toLowerCase() === company.toLowerCase())
    try {
      const created = store.actions.createLead({
        name, email, company: known?.name ?? company, companyId: known?.id, title: form.title.trim(),
        source: form.source, status: "new", ownerId: form.ownerId, notes: form.notes.trim(),
        createdAt: iso(Math.max(Date.now(), NOW)),
      })
      onClose()
      onCreate?.(created)
    } catch (error) {
      errors = { submit: error instanceof Error ? error.message : t("The lead could not be saved.") }
    }
  }
</script>

<Drawer {open} onOpenChange={(next) => { if (!next) onClose() }} side="end">
  <DrawerBackdrop />
  <DrawerContent aria-label={heading} class="[--drawer-width:440px]">
    <form onsubmit={save} novalidate class="flex h-full min-h-0 flex-col">
      <DrawerHeader class="px-5 pt-6 sm:px-6">
        <DrawerTitle>{heading}</DrawerTitle>
        <DrawerDescription>{t("Record an inquiry from a clinic that may buy.")}</DrawerDescription>
      </DrawerHeader>
      <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
        <LabelledField name="name" label={t("Full name")} error={errors.name}>
          <Input value={form.name} onValueChange={(value) => update("name", value)} autocomplete="name" required autofocus />
        </LabelledField>
        <LabelledField name="email" label={t("Email")} error={errors.email}>
          <Input value={form.email} onValueChange={(value) => update("email", value)} type="email" autocomplete="email" dir="ltr" class="text-start" required />
        </LabelledField>
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField name="company" label={t("Company")} error={errors.company}>
            <Input value={form.company} onValueChange={(value) => update("company", value)} autocomplete="organization" required />
          </LabelledField>
          <LabelledField name="title" label={t("Job title")}>
            <Input value={form.title} onValueChange={(value) => update("title", value)} autocomplete="organization-title" />
          </LabelledField>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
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
          <Textarea value={form.notes} oninput={(event) => update("notes", event.currentTarget.value)} rows={4} placeholder={t("What did they ask about?")} />
        </LabelledField>
        {#if errors.submit}<p role="alert" class="text-[13px] text-destructive">{errors.submit}</p>{/if}
      </div>
      <DrawerFooter class="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        <Button type="button" variant="ghost" onclick={onClose}>{t("Cancel")}</Button>
        <Button type="submit" variant="primary">{t("Add lead")}</Button>
      </DrawerFooter>
    </form>
  </DrawerContent>
</Drawer>
