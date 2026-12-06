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

import { NOW, iso, type Lead } from "../data"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { me, useStore } from "../store"

import { leadSources } from "../crm-lead"

const blank = (ownerId: string) => ({
  name: "", email: "", title: "", company: "", source: "website" as Lead["source"], ownerId, notes: "",
})


type LeadErrors = Partial<Record<"name" | "email" | "company" | "ownerId" | "submit", string>>

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; create: [lead: Lead] }>()
const { state, actions } = useStore()
const t = useT()
const defaultOwner = computed(() => me(state)?.id ?? "")
const form = ref(blank(defaultOwner.value))
const errors = ref<LeadErrors>({})
watch([() => props.open, defaultOwner], ([open, owner]) => {
  if (!open) return
  form.value = blank(owner)
  errors.value = {}
})
const update = <K extends keyof ReturnType<typeof blank>>(key: K, value: ReturnType<typeof blank>[K]) => {
    form.value = { ...form.value, [key]: value }
    errors.value = { ...errors.value, [key]: undefined, submit: undefined }
  }

const save = (event: SubmitEvent) => {
    event.preventDefault()
    const name = form.value.name.trim()
    const email = form.value.email.trim().toLowerCase()
    const company = form.value.company.trim()
    const next: LeadErrors = {}
    if (!name) next.name = t("Enter the lead's name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (state.leads.some((row) => row.status !== "converted" && row.email.toLowerCase() === email)) {
      next.email = t("An open lead already uses this email.")
    }
    if (!company) next.company = t("Enter the clinic or company name.")
    if (!state.team.some((member) => member.id === form.value.ownerId)) next.ownerId = t("Choose a lead owner.")
    errors.value = next
    if (Object.keys(next).length) return

    // Link the inquiry to a company already in the CRM when the name matches.
    const known = state.companies.find((row) => row.name.trim().toLowerCase() === company.toLowerCase())
    try {
      const created = actions.createLead({
        name, email, company: known?.name ?? company, companyId: known?.id, title: form.value.title.trim(),
        source: form.value.source, status: "new", ownerId: form.value.ownerId, notes: form.value.notes.trim(),
        createdAt: iso(Math.max(Date.now(), NOW)),
      })
      emit("close")
      emit("create", created)
    } catch (error) {
      errors.value = { submit: error instanceof Error ? error.message : t("The lead could not be saved.") }
    }
  }

const heading = computed(() => t("Add lead"))

const owners = computed(() => state.team.filter((member) => member.status === "active" || member.id === form.value.ownerId))
</script>

<template>
  <Drawer :open="open" @open-change="(next) => { if (!next) emit('close') }" side="end">
      <DrawerBackdrop />
      <DrawerContent :aria-label="heading" class="[--drawer-width:440px]">
        <form @submit="save" novalidate class="flex h-full min-h-0 flex-col">
          <DrawerHeader class="px-5 pt-6 sm:px-6">
            <DrawerTitle>{{ heading }}</DrawerTitle>
            <DrawerDescription>{{ t("Record an inquiry from a clinic that may buy.") }}</DrawerDescription>
          </DrawerHeader>
          <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" :label='t("Full name")' :error="errors.name">
              <Input :value="form.name" @input='(event) => update("name", (event.target as HTMLInputElement).value)' autocomplete="name" required autofocus />
            </LabelledField>
            <LabelledField name="email" :label='t("Email")' :error="errors.email">
              <Input :value="form.email" @input='(event) => update("email", (event.target as HTMLInputElement).value)' type="email" autocomplete="email" dir="ltr" class="text-start" required />
            </LabelledField>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField name="company" :label='t("Company")' :error="errors.company">
                <Input :value="form.company" @input='(event) => update("company", (event.target as HTMLInputElement).value)' autocomplete="organization" required />
              </LabelledField>
              <LabelledField name="title" :label='t("Job title")'>
                <Input :value="form.title" @input='(event) => update("title", (event.target as HTMLInputElement).value)' autocomplete="organization-title" />
              </LabelledField>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField :label='t("Source")'>
                <Choice :label='t("Source")' :value="form.source" @change='(value) => update("source", value as Lead["source"])' :options="Object.entries(leadSources).map(([value, label]) => ({ value, label: t(label) }))" />
              </LabelledField>
              <LabelledField :label='t("Owner")' :error="errors.ownerId">
                <Choice :label='t("Owner")' :value="form.ownerId || null" @change='(value) => update("ownerId", value)' :options="owners.map((member) => ({ value: member.id, label: member.name }))" />
              </LabelledField>
            </div>
            <LabelledField name="notes" :label='t("Notes")'>
              <Textarea :value="form.notes" @input='(event) => update("notes", (event.target as HTMLInputElement).value)' :rows="4" :placeholder='t("What did they ask about?")' />
            </LabelledField>
            <template v-if="errors.submit"><p role="alert" class="text-[13px] text-destructive">{{ errors.submit }}</p></template>
          </div>
          <DrawerFooter class="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" @click="emit('close')">{{ t("Cancel") }}</Button>
            <Button type="submit" variant="primary">{{ t("Add lead") }}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
</template>
