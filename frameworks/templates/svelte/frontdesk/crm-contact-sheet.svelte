<script lang="ts">
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import {
    Drawer,
    DrawerBackdrop,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
  } from "$lib/components/keyframery/drawer"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { NOW, iso, type Contact } from "./data"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { me, useStore } from "./store.svelte"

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

  let { contact, open, onClose, onCreate }: {
    contact?: Contact
    open: boolean
    onClose: () => void
    onCreate?: (contact: Contact) => void
  } = $props()

  const store = useStore()
  const t = useT()
  let workspace = $derived(store.state)
  let defaultOwner = $derived(me(workspace)?.id ?? "")
  let form = $state(untrack(() => fieldsFor(contact, defaultOwner)))
  let errors = $state<{ name?: string; email?: string; ownerId?: string; submit?: string }>({})

  $effect(() => {
    if (!open) return
    form = fieldsFor(contact, defaultOwner)
    errors = {}
  })

  const update = (key: keyof ContactFields, value: string) => {
    form[key] = value
    errors = { ...errors, [key]: undefined, submit: undefined }
  }

  const save = (event: SubmitEvent) => {
    event.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!name) next.name = t("Enter the contact's name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (workspace.contacts.some((row) => row.id !== contact?.id && row.email.toLowerCase() === email)) {
      next.email = t("A contact with this email already exists.")
    }
    if (!workspace.team.some((member) => member.id === form.ownerId)) next.ownerId = t("Choose a contact owner.")
    errors = next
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
        store.actions.updateContact(contact.id, fields)
        onClose()
      } else {
        const created = store.actions.createContact({ ...fields, status: "active", createdAt: iso(Math.max(Date.now(), NOW)) })
        onClose()
        onCreate?.(created)
      }
    } catch (error) {
      errors = { submit: error instanceof Error ? error.message : t("The contact could not be saved.") }
    }
  }

  let heading = $derived(t(contact ? "Edit contact" : "Add contact"))
  let owners = $derived(workspace.team.filter((member) => member.status === "active" || member.id === form.ownerId))
</script>

<Drawer {open} onOpenChange={(next) => { if (!next) onClose() }} side="end">
  <DrawerBackdrop />
  <DrawerContent aria-label={heading} class="[--drawer-width:440px]">
    <form onsubmit={save} novalidate class="flex h-full min-h-0 flex-col">
      <DrawerHeader class="px-5 pt-6 sm:px-6">
        <DrawerTitle>{heading}</DrawerTitle>
        <DrawerDescription>{contact ? contact.name : t("Add someone you work with at a clinic.")}</DrawerDescription>
      </DrawerHeader>
      <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
        <LabelledField name="name" label={t("Full name")} error={errors.name}>
          <Input value={form.name} oninput={(event) => update("name", event.currentTarget.value)} autocomplete="name" required autofocus />
        </LabelledField>
        <LabelledField name="email" label={t("Email")} error={errors.email}>
          <Input value={form.email} oninput={(event) => update("email", event.currentTarget.value)} type="email" autocomplete="email" dir="ltr" class="text-start" required />
        </LabelledField>
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField name="title" label={t("Job title")}>
            <Input value={form.title} oninput={(event) => update("title", event.currentTarget.value)} autocomplete="organization-title" />
          </LabelledField>
          <LabelledField name="phone" label={t("Phone")}>
            <Input value={form.phone} oninput={(event) => update("phone", event.currentTarget.value)} type="tel" autocomplete="tel" dir="ltr" class="text-start" />
          </LabelledField>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField label={t("Company")}>
            <Choice label={t("Company")} value={form.companyId} onChange={(value) => update("companyId", value)}
              options={[{ value: "none", label: t("No company") }, ...workspace.companies.map((row) => ({ value: row.id, label: row.name }))]} />
          </LabelledField>
          <LabelledField label={t("Owner")} error={errors.ownerId}>
            <Choice label={t("Owner")} value={form.ownerId || null} onChange={(value) => update("ownerId", value)}
              options={owners.map((member) => ({ value: member.id, label: member.name }))} />
          </LabelledField>
        </div>
        <LabelledField name="tags" label={t("Tags")} hint={t("Separate tags with commas.")}>
          <Input value={form.tags} oninput={(event) => update("tags", event.currentTarget.value)} />
        </LabelledField>
        <LabelledField name="notes" label={t("Notes")}>
          <Textarea value={form.notes} oninput={(event) => update("notes", event.currentTarget.value)} rows={3} />
        </LabelledField>
        {#if errors.submit}<p role="alert" class="text-[13px] text-destructive">{errors.submit}</p>{/if}
      </div>
      <DrawerFooter class="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        <Button type="button" variant="ghost" onclick={onClose}>{t("Cancel")}</Button>
        <Button type="submit" variant="primary">{contact ? t("Save changes") : t("Add contact")}</Button>
      </DrawerFooter>
    </form>
  </DrawerContent>
</Drawer>
