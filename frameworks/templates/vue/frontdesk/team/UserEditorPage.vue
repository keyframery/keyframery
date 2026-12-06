<script setup lang="ts">
import { computed, mergeProps, reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { ErrorPage } from "../errors"
import { translate, useLanguage } from "../i18n"
import { Choice, InlineLink, LabelledField, PageHeader, pageStack } from "../kit"
import { canEditMember, canGrantRole } from "../people-access"
import { usePeopleT, type PeopleMessage } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

const props = defineProps<{ id?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const language = useLanguage()
const usersPath = "/team/users"
const member = computed(() => state.team.find((entry) => entry.id === props.id))
const roles = computed(() => state.roles.filter((role) => role.id !== "owner" && canGrantRole(state, role)))
const assigned = computed(() => state.roles.find((role) => role.id === member.value?.role))
const source = member.value
type Form = { name: string; email: string; title: string; role: string; department: string; phone: string; bio: string }
const fields: { key: keyof Form; label: PeopleMessage; type?: "email" | "tel"; maxlength?: number; autocomplete?: string }[] = [
  { key: "name", label: "Full name", autocomplete: "off" },
  { key: "email", label: "Email", type: "email", maxlength: 254, autocomplete: "off" },
  { key: "title", label: "Job title" },
  { key: "department", label: "Department" },
  { key: "phone", label: "Phone", type: "tel" },
]
const values = reactive<Form>({
  name: source?.name ?? "", email: source?.email ?? "", title: source?.title ?? "", department: source?.department ?? "",
  role: source?.role ?? roles.value.find((role) => role.id === "member")?.id ?? roles.value[0]?.id ?? "",
  phone: source?.phone ?? "", bio: source?.bio ?? "",
})
const errors = ref<Partial<Record<keyof Form, string>>>({})
const failure = ref("")
const back = computed(() => member.value ? `${usersPath}/${encodeURIComponent(member.value.id)}` : usersPath)
function change(field: keyof Form, value: string) {
  values[field] = value
  delete errors.value[field]
  failure.value = ""
}

function submit() {
  const id = member.value?.id
  const name = values.name.trim()
  const email = values.email.trim().toLowerCase()
  const next: typeof errors.value = {}
  if (!name) next.name = t("Enter a full name.")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
  else if (state.team.some((user) => user.id !== id && user.email === email)) next.email = t("This email already belongs to a user.")
  if (!id && !roles.value.some((role) => role.id === values.role)) next.role = t("Choose a role for this user.")
  errors.value = next
  failure.value = ""
  if (Object.keys(next).length) return
  const profile = { name, email, title: values.title.trim(), department: values.department.trim() || undefined }
  try {
    if (id) {
      actions.updateMember(id, { ...profile, phone: values.phone.trim() || undefined, bio: values.bio.trim() || undefined })
      router.navigate(back.value)
    } else {
      const created = actions.createMember({ ...profile, role: values.role })
      router.navigate(`${usersPath}/${encodeURIComponent(created.id)}`)
    }
  } catch (error) {
    failure.value = error instanceof Error ? error.message : t("The user could not be saved.")
  }
}
</script>

<template>
  <ErrorPage v-if="id && !member" code="404" />
  <ErrorPage v-else-if="member && !canEditMember(state, member)" code="403" />
  <div v-else :class="pageStack">
    <PageHeader :title="t(member ? 'Edit user' : 'Create user')"
      :description="member?.name ?? t('Add a teammate to {workspace}.', { workspace: state.settings.name })"
      :back="{ to: back, label: member?.name ?? t('Users') }" />
    <form novalidate class="w-full max-w-3xl" @submit.prevent="submit">
      <Card class="gap-4">
        <CardHeader>
          <CardTitle>
            <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
            {{ t("User details") }}
          </CardTitle>
        </CardHeader>
        <CardContent class="grid gap-4 sm:grid-cols-2">
          <LabelledField v-for="field in (member ? fields : fields.slice(0, 4))" :key="field.key" :label="t(field.label)" :error="errors[field.key]">
            <Input :value="values[field.key]" :type="field.type" :maxlength="field.maxlength ?? 120" :autocomplete="field.autocomplete"
              :dir="field.type ? 'ltr' : undefined" :class="field.type ? 'rtl:text-right' : undefined" :data-page-autofocus="field.key === 'name' ? '' : undefined"
              @input="change(field.key, ($event.target as HTMLInputElement).value)" />
          </LabelledField>
          <LabelledField v-if="!member" :label="t('Role')" :error="errors.role" class="sm:col-span-2">
            <Choice :label="t('Role')" :value="values.role || null" :placeholder="t('Choose a role')"
              :options="roles.map((role) => ({ value: role.id, label: translate(language, role.name) }))" @change="change('role', $event)" />
          </LabelledField>
          <template v-else>
            <div v-if="assigned" class="flex flex-col gap-1.5">
              <p class="text-[13px] font-medium">{{ t("Role") }}</p>
              <InlineLink :to="`/team/roles/${encodeURIComponent(assigned.id)}`" class="self-start">{{ translate(language, assigned.name) }}</InlineLink>
            </div>
            <LabelledField :label="t('About')" class="sm:col-span-2">
              <Textarea :value="values.bio" :rows="3" :maxlength="500" @input="change('bio', ($event.target as HTMLTextAreaElement).value)" />
            </LabelledField>
          </template>
          <p v-if="failure" role="alert" class="text-[13px] text-destructive sm:col-span-2">{{ failure }}</p>
        </CardContent>
        <CardFooter class="flex justify-end gap-2 border-t border-border/70 pt-4">
          <Button><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, back))"><component :is="children" /></a></template>{{ t("Cancel") }}</Button>
          <Button type="submit" variant="primary" :data-agent-confirm="member ? `Saves the profile for ${member.name}` : `Creates an active user with the ${roles.find((role) => role.id === values.role)?.name ?? 'selected'} role`">
            {{ t(member ? "Save changes" : "Create user") }}
          </Button>
        </CardFooter>
      </Card>
    </form>
  </div>
</template>
