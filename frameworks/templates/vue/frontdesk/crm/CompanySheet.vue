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

import { asciiDigits } from "../crm-values"
import { NOW, iso, type Company } from "../data"
import { localeForLanguage } from "../format"
import { translate, useLanguage, useT, type Language } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { me, useStore } from "../store"

import { companyStatuses } from "../crm-company"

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

type CompanyErrors = Partial<Record<"name" | "domain" | "industry" | "size" | "ownerId" | "submit", string>>

const props = defineProps<{ company?: Company; open: boolean }>()
const emit = defineEmits<{ close: []; create: [company: Company] }>()
const { state, actions } = useStore()
const t = useT()
const language = useLanguage()
const defaultOwner = computed(() => me(state)?.id ?? "")
const form = ref(fieldsFor(props.company, defaultOwner.value, language.value))
const specialties = computed(() => [...new Set(state.companies.map((row) => row.industry).filter(Boolean))].sort())
const errors = ref<CompanyErrors>({})

watch([() => props.open, () => props.company, defaultOwner, language], ([open, company, owner, locale]) => {
  if (!open) return
  form.value = fieldsFor(company, owner, locale)
  errors.value = {}
})

const update = <K extends keyof CompanyFields>(key: K, value: CompanyFields[K]) => {
  form.value = { ...form.value, [key]: value }
  errors.value = { ...errors.value, [key === "newIndustry" ? "industry" : key]: undefined, submit: undefined }
}

const save = (event: SubmitEvent) => {
  event.preventDefault()
  const name = form.value.name.trim()
  const domain = domainOf(form.value.domain)
  const sizeText = asciiDigits(form.value.size).trim()
  const size = Number(sizeText)
  const industry = (form.value.industry === OTHER ? form.value.newIndustry : form.value.industry).trim()
  const next: CompanyErrors = {}
  if (!name) next.name = t("Enter the company's name.")
  else if (state.companies.some((row) => row.id !== props.company?.id && row.name.trim().toLowerCase() === name.toLowerCase())) {
    next.name = t("A company with this name already exists.")
  }
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(domain)) next.domain = t("Enter a website domain, like birchline.health.")
  else if (state.companies.some((row) => row.id !== props.company?.id && row.domain.toLowerCase() === domain)) {
    next.domain = t("Another company uses this domain.")
  }
  if (!industry) next.industry = t(form.value.industry === OTHER ? "Enter the new specialty." : "Choose a specialty.")
  if (!/^\d*$/.test(sizeText) || !Number.isSafeInteger(size)) next.size = t("Enter a whole number of people.")
  if (!state.team.some((member) => member.id === form.value.ownerId)) next.ownerId = t("Choose a company owner.")
  errors.value = next
  if (Object.keys(next).length) return

  const fields = {
    name,
    domain,
    // A new specialty reuses an existing one's spelling when only the case differs.
    industry: specialties.value.find((value) => value.toLowerCase() === industry.toLowerCase()) ?? industry,
    status: form.value.status,
    size,
    ownerId: form.value.ownerId,
    address: {
      line1: form.value.line1.trim(),
      city: form.value.city.trim(),
      region: form.value.region.trim() || undefined,
      postcode: form.value.postcode.trim(),
      country: form.value.country.trim(),
    },
    description: form.value.description.trim(),
  }
  try {
    if (props.company) {
      actions.updateCompany(props.company.id, fields)
      emit("close")
    } else {
      const created = actions.createCompany({ ...fields, createdAt: iso(Math.max(Date.now(), NOW)) })
      emit("close")
      emit("create", created)
    }
  } catch (error) {
    errors.value = { submit: error instanceof Error ? error.message : t("The company could not be saved.") }
  }
}

const heading = computed(() => t(props.company ? "Edit company" : "Add company"))

const owners = computed(() => state.team.filter((member) => member.status === "active" || member.id === form.value.ownerId))
</script>

<template>
  <Drawer :open="open" @open-change="(next) => { if (!next) emit('close') }" side="end">
      <DrawerBackdrop />
      <DrawerContent :aria-label="heading" class="[--drawer-width:440px]">
        <form @submit="save" novalidate class="flex h-full min-h-0 flex-col">
          <DrawerHeader class="px-5 pt-6 sm:px-6">
            <DrawerTitle>{{ heading }}</DrawerTitle>
            <DrawerDescription>{{ company ? company.name : t("Add a clinic or care network you sell to.") }}</DrawerDescription>
          </DrawerHeader>
          <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4 sm:px-6">
            <LabelledField name="name" :label='t("Company name")' :error="errors.name">
              <Input :value="form.name" @input='(event) => update("name", (event.target as HTMLInputElement).value)' autocomplete="organization" required autofocus />
            </LabelledField>
            <LabelledField name="domain" :label='t("Website")' :error="errors.domain">
              <Input :value="form.domain" @input='(event) => update("domain", (event.target as HTMLInputElement).value)' inputmode="url" placeholder="birchline.health" autocomplete="url" dir="ltr" class="text-start" required />
            </LabelledField>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField :label='t("Specialty")' :error="form.industry === OTHER ? undefined : errors.industry">
                <Choice :label='t("Specialty")' :value="form.industry || null" :placeholder='t("Choose a specialty")' @change='(value) => update("industry", value)' :options='[...specialties.map((value) => ({ value, label: translate(language, value) })), { value: OTHER, label: t("Other…") }]' />
              </LabelledField>
              <LabelledField :label='t("Status")'>
                <Choice :label='t("Status")' :value="form.status" @change='(value) => update("status", value as Company["status"])' :options="Object.entries(companyStatuses).map(([value, label]) => ({ value, label: t(label) }))" />
              </LabelledField>
            </div>
            <template v-if="form.industry === OTHER"><LabelledField name="newIndustry" :label='t("New specialty")' :error="errors.industry">
                <Input :value="form.newIndustry" @input='(event) => update("newIndustry", (event.target as HTMLInputElement).value)' autofocus />
              </LabelledField></template>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField :label='t("Owner")' :error="errors.ownerId">
                <Choice :label='t("Owner")' :value="form.ownerId || null" @change='(value) => update("ownerId", value)' :options="owners.map((member) => ({ value: member.id, label: member.name }))" />
              </LabelledField>
              <LabelledField name="size" :label='t("Team size")' :error="errors.size">
                <Input :value="form.size" @input='(event) => update("size", (event.target as HTMLInputElement).value)' inputmode="numeric" dir="ltr" class="text-start" :placeholder='t("Optional")' />
              </LabelledField>
            </div>
            <LabelledField name="line1" :label='t("Street address")'>
              <Input :value="form.line1" @input='(event) => update("line1", (event.target as HTMLInputElement).value)' autocomplete="address-line1" />
            </LabelledField>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField name="city" :label='t("City")'>
                <Input :value="form.city" @input='(event) => update("city", (event.target as HTMLInputElement).value)' autocomplete="address-level2" />
              </LabelledField>
              <LabelledField name="region" :label='t("State or region")'>
                <Input :value="form.region" @input='(event) => update("region", (event.target as HTMLInputElement).value)' autocomplete="address-level1" />
              </LabelledField>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <LabelledField name="postcode" :label='t("Postcode")'>
                <Input :value="form.postcode" @input='(event) => update("postcode", (event.target as HTMLInputElement).value)' autocomplete="postal-code" dir="ltr" class="text-start" />
              </LabelledField>
              <LabelledField name="country" :label='t("Country")'>
                <Input :value="form.country" @input='(event) => update("country", (event.target as HTMLInputElement).value)' autocomplete="country-name" />
              </LabelledField>
            </div>
            <LabelledField name="description" :label='t("About the company")'>
              <Textarea :value="form.description" @input='(event) => update("description", (event.target as HTMLInputElement).value)' :rows="3" />
            </LabelledField>
            <template v-if="errors.submit"><p role="alert" class="text-[13px] text-destructive">{{ errors.submit }}</p></template>
          </div>
          <DrawerFooter class="flex-row items-center justify-end border-t border-border pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <Button type="button" variant="ghost" @click="emit('close')">{{ t("Cancel") }}</Button>
            <Button type="submit" variant="primary">{{ company ? t("Save changes") : t("Add company") }}</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
</template>
