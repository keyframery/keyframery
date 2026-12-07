<script setup lang="ts">
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/keyframery/drawer"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { NOW, iso, type Contact } from "../data"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { me, useStore } from "../store"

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

type ContactErrors = { name?: string; email?: string; ownerId?: string; submit?: string }

const props = defineProps<{ contact?: Contact; open: boolean }>()
const emit = defineEmits<{ close: []; create: [contact: Contact] }>()
const { state, actions } = useStore()
const t = useT()
const defaultOwner = computed(() => me(state)?.id ?? "")
const form = ref(fieldsFor(props.contact, defaultOwner.value))
const errors = ref<ContactErrors>({})
watch([() => props.open, () => props.contact, defaultOwner], ([open, contact, owner]) => {
  if (!open) return
  form.value = fieldsFor(contact, owner)
  errors.value = {}
})

const update = (key: keyof ContactFields, value: string) => {
  form.value = { ...form.value, [key]: value }
  errors.value = { ...errors.value, [key]: undefined, submit: undefined }
}

const save = (event: SubmitEvent) => {
  event.preventDefault()
  const name = form.value.name.trim()
  const email = form.value.email.trim().toLowerCase()
  const next: ContactErrors = {}
  if (!name) next.name = t("Enter the contact's name.")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
  else if (state.contacts.some((row) => row.id !== props.contact?.id && row.email.toLowerCase() === email)) {
    next.email = t("A contact with this email already exists.")
  }
  if (!state.team.some((member) => member.id === form.value.ownerId)) next.ownerId = t("Choose a contact owner.")
  errors.value = next
  if (Object.keys(next).length) return

  const fields = {
    name,
    email,
    title: form.value.title.trim(),
    phone: form.value.phone.trim() || undefined,
    companyId: form.value.companyId === "none" ? undefined : form.value.companyId,
    ownerId: form.value.ownerId,
    tags: [...new Set(form.value.tags.split(",").map((tag) => tag.trim()).filter(Boolean))],
    notes: form.value.notes.trim(),
  }
  try {
    if (props.contact) {
      actions.updateContact(props.contact.id, fields)
      emit("close")
    } else {
      const created = actions.createContact({ ...fields, status: "active", createdAt: iso(Math.max(Date.now(), NOW)) })
      emit("close")
      emit("create", created)
    }
  } catch (error) {
    errors.value = { submit: error instanceof Error ? error.message : t("The contact could not be saved.") }
  }
}

const heading = computed(() => t(props.contact ? "Edit contact" : "Add contact"))
const owners = computed(() => state.team.filter((member) => member.status === "active" || member.id === form.value.ownerId))
</script>

<template>
  <Drawer :open="open" @open-change="(next) => { if (!next) emit('close') }" side="end">
      <DrawerBackdrop />
      <DrawerContent :aria-label="heading" class="[--drawer-width:440px]">
        <form @submit="save" novalidate class="flex h-full min-h-0 flex-col">
          <DrawerHeader class="px-5 pt-6 sm:px-6">
            <DrawerTitle>{{ heading }}</DrawerTitle>
            <DrawerDescription>{{ contact ? contact.name : t("Add someone you work with at a clinic.") }}</DrawerDescription>
          </DrawerHeader>
          <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" :label='t("Full name")' :error="errors.name">
              <Input :value="form.name" @input='(event) => update("name", (event.target as HTMLInputElement).value)' autocomplete="name" required autofocus />
            </LabelledField>
            <LabelledField name="email" :label='t("Email")' :error="errors.email">
              <Input :value="form.email" @input='(event) => update("email", (event.target as HTMLInputElement).value)' type="email" autocomplete="email" dir="ltr" class="text-start" required />
            </LabelledField>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField name="title" :label='t("Job title")'>
                <Input :value="form.title" @input='(event) => update("title", (event.target as HTMLInputElement).value)' autocomplete="organization-title" />
              </LabelledField>
              <LabelledField name="phone" :label='t("Phone")'>
                <Input :value="form.phone" @input='(event) => update("phone", (event.target as HTMLInputElement).value)' type="tel" autocomplete="tel" dir="ltr" class="text-start" />
              </LabelledField>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField :label='t("Company")'>
                <Choice :label='t("Company")' :value="form.companyId" @change='(value) => update("companyId", value)' :options='[{ value: "none", label: t("No company") }, ...state.companies.map((row) => ({ value: row.id, label: row.name }))]' />
              </LabelledField>
              <LabelledField :label='t("Owner")' :error="errors.ownerId">
                <Choice :label='t("Owner")' :value="form.ownerId || null" @change='(value) => update("ownerId", value)' :options="owners.map((member) => ({ value: member.id, label: member.name }))" />
              </LabelledField>
            </div>
            <LabelledField name="tags" :label='t("Tags")' :hint='t("Separate tags with commas.")'>
              <Input :value="form.tags" @input='(event) => update("tags", (event.target as HTMLInputElement).value)' />
            </LabelledField>
            <LabelledField name="notes" :label='t("Notes")'>
              <Textarea :value="form.notes" @input='(event) => update("notes", (event.target as HTMLInputElement).value)' :rows="3" />
            </LabelledField>
            <template v-if="errors.submit"><p role="alert" class="text-[13px] text-destructive">{{ errors.submit }}</p></template>
          </div>
          <DrawerFooter class="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" @click="emit('close')">{{ t("Cancel") }}</Button>
            <Button type="submit" variant="primary">{{ contact ? t("Save changes") : t("Add contact") }}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
</template>
