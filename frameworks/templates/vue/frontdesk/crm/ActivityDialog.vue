<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { kindsIn, urlFor } from "../crm-activity"
import { asciiDigits, crmNow } from "../crm-values"
import { NOW, type Activity } from "../data"
import { useT } from "../i18n"
import { Choice, FrontdeskDatePicker, LabelledField } from "../kit"
import { useRouter } from "../router"
import { me, useStore } from "../store"

const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const initialDeal = state.deals.find((row) => row.id === router.query.get("deal"))
const initialContact = state.contacts.find((row) => row.id === (initialDeal?.contactId ?? router.query.get("contact")))
const initialCompany = state.companies.find((row) => row.id === (initialDeal?.companyId ?? initialContact?.companyId ?? router.query.get("company")))
const today = new Date(NOW).toISOString().slice(0, 10)
const type = ref<Activity["type"]>("call")
const title = ref("")
const body = ref("")
const day = ref<string | null>(today)
const minutes = ref("")
const companyId = ref(initialCompany?.id ?? "none")
const contactId = ref(initialContact?.id ?? "none")
const dealId = ref(initialDeal?.id ?? "none")
type Errors = { title?: string; day?: string; minutes?: string; save?: string }
const errors = ref<Errors>({})
const companies = computed(() => state.companies)
const contacts = computed(() => state.contacts.filter((row) => companyId.value === "none" || row.companyId === companyId.value))
const deals = computed(() => state.deals.filter((row) => companyId.value === "none" || row.companyId === companyId.value))
const options = (rows: { id: string; name: string }[]) => [{ value: "none", label: t("None") }, ...rows.map((row) => ({ value: row.id, label: row.name }))]

function selectCompany(id: string) {
  companyId.value = id
  contactId.value = "none"
  dealId.value = "none"
}
function selectContact(id: string) {
  contactId.value = id
  const contact = contacts.value.find((row) => row.id === id)
  if (companyId.value === "none" && contact?.companyId) companyId.value = contact.companyId
}
function selectDeal(id: string) {
  dealId.value = id
  const deal = deals.value.find((row) => row.id === id)
  if (!deal) return
  const contact = state.contacts.find((row) => row.id === contactId.value)
  companyId.value = deal.companyId
  if (contact?.companyId !== deal.companyId) contactId.value = deal.contactId ?? "none"
}

function submit(event: SubmitEvent) {
  event.preventDefault()
  const next: Errors = {}
  const duration = type.value !== "note" && minutes.value.trim() ? Number(asciiDigits(minutes.value)) : undefined
  if (!title.value.trim()) next.title = t("Enter a title.")
  if (!day.value || !Number.isFinite(Date.parse(day.value)) || (event.currentTarget as HTMLFormElement).querySelector("input:invalid")) {
    next.day = t("Enter a valid activity date.")
  }
  if (duration !== undefined && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) next.minutes = t("Enter 1 to 1,440 minutes.")
  errors.value = next
  if (Object.keys(next).length || !day.value) return
  const owner = me(state)
  if (!owner) return
  const at = day.value === today
    ? day.value + new Date(crmNow()).toISOString().slice(10)
    : new Date(day.value + "T12:00:00Z").toISOString()
  try {
    const activity = actions.logActivity({
      type: type.value, title: title.value.trim(), body: body.value.trim(), ownerId: owner.id,
      companyId: companyId.value === "none" ? undefined : companyId.value,
      contactId: contactId.value === "none" ? undefined : contactId.value,
      dealId: dealId.value === "none" ? undefined : dealId.value,
      createdAt: at, completedAt: at, duration,
    }, "log")
    router.navigate(urlFor(activity.id))
  } catch (error) {
    errors.value = { save: error instanceof Error ? error.message : t("Could not log the activity.") }
  }
}
</script>

<template>
  <Dialog open @open-change="(open) => { if (!open) emit('close') }">
      <DialogBackdrop />
      <DialogContent class="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader class="mb-4">
          <DialogTitle>{{ t("Log activity") }}</DialogTitle>
          <DialogDescription><bdi>{{ t("Record a call, meeting or note and link it to your CRM records.") }}</bdi></DialogDescription>
        </DialogHeader>
        <form novalidate @submit="submit" class="grid gap-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <LabelledField :label='t("Type")'><Choice :label='t("Type")' :value="type" :options="kindsIn(t)" @change="(value) => type = value as Activity['type']" /></LabelledField>
            <LabelledField :label='t("Activity date")' :error="errors.day"><FrontdeskDatePicker :label='t("Activity date")' :value="day" @change="day = $event" /></LabelledField>
          </div>
          <LabelledField :label='t("Title")' :error="errors.title"><Input :value="title" @input="(event) => title = (event.target as HTMLInputElement).value" autofocus :maxlength="140" /></LabelledField>
          <LabelledField :label='t("Notes")'><Textarea :rows="3" :value="body" @input="(event) => body = (event.target as HTMLTextAreaElement).value" :placeholder='t("What happened and what comes next?")' /></LabelledField>
          <div class="grid gap-3 sm:grid-cols-2">
            <LabelledField :label='t("Company")'>
              <Choice :label='t("Company")' :value="companyId" :options="options(companies)" @change="selectCompany" />
            </LabelledField>
            <LabelledField :label='t("Contact")'>
              <Choice :label='t("Contact")' :value="contactId" :options="options(contacts)" @change="selectContact" />
            </LabelledField>
            <LabelledField :label='t("Deal")'>
              <Choice :label='t("Deal")' :value="dealId" :options="options(deals)" @change="selectDeal" />
            </LabelledField>
            <template v-if='type !== "note"'><LabelledField :label='t("Duration (minutes)")' :error="errors.minutes"><Input inputmode="numeric" :value="minutes" @input="(event) => minutes = (event.target as HTMLInputElement).value" :placeholder='t("Optional")' /></LabelledField></template>
          </div>
          <template v-if="errors.save"><p role="alert" class="text-sm text-destructive">{{ errors.save }}</p></template>
          <DialogFooter class="gap-2">
            <DialogClose>{{ t("Cancel") }}</DialogClose>
            <Button variant="primary" type="submit">{{ t("Log activity") }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
</template>
