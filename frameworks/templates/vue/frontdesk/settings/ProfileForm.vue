<script setup lang="ts">
import { Upload } from "@lucide/vue"
import { computed, reactive, ref } from "vue"

import { FileInput, FileInputTrigger } from "@/components/keyframery/file-input"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import { isEmail } from "../auth-service"
import type { Member } from "../data"
import { useT } from "../i18n"
import { Choice, icon, LabelledField, PersonAvatar } from "../kit"
import { TIMEZONES } from "../settings"
import { FormCard } from "../settings-kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ person: Member }>()
const { state, actions } = useStore()
const t = useT()

const profileFrom = (person: Member, timezone: string) => ({
  name: person.name, email: person.email, title: person.title, phone: person.phone ?? "", bio: person.bio ?? "", timezone: person.timezone ?? timezone,
})
type Draft = ReturnType<typeof profileFrom>
const profile = computed(() => profileFrom(props.person, state.settings.timezone))
const draft = reactive<Draft>({ ...profile.value })
const errors = ref<Partial<Record<keyof Draft, string>>>({})
const photoError = ref("")
const dirty = computed(() => (Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== profile.value[key]))
const timezones = computed(() => TIMEZONES.some(({ value }) => value === draft.timezone) ? TIMEZONES : [...TIMEZONES, { value: draft.timezone, label: draft.timezone }])

function update(key: keyof Draft, value: string) {
  draft[key] = value
  errors.value = { ...errors.value, [key]: "" }
}
function save() {
  const clean = { ...draft, name: draft.name.trim(), email: draft.email.trim().toLowerCase(), title: draft.title.trim(), phone: draft.phone.trim(), bio: draft.bio.trim() }
  const next: typeof errors.value = {}
  if (!clean.name) next.name = t("Enter your name.")
  if (!isEmail(clean.email)) next.email = t("Enter a valid email address.")
  else if (state.team.some((member) => member.id !== props.person.id && member.email.toLowerCase() === clean.email)) next.email = t("A teammate already uses that address.")
  errors.value = next
  if (Object.keys(next).length) return
  actions.updateProfile(clean)
  Object.assign(draft, clean)
}
function reset() {
  Object.assign(draft, profile.value)
  errors.value = {}
}
function changePhoto(files: File[]) {
  const [file] = files
  if (!file) return
  photoError.value = ""
  const next = URL.createObjectURL(file)
  const before = props.person.avatar
  actions.updateProfile({ avatar: next })
  if (before?.startsWith("blob:")) URL.revokeObjectURL(before)
}
const value = (event: Event) => (event.target as HTMLInputElement | HTMLTextAreaElement).value
</script>

<template>
  <FormCard
    :title="t('Profile')"
    :description="t('Shown to teammates across Larkspur.')"
    :dirty="dirty"
    :confirm="`Saves the profile for ${person.name}`"
    resettable
    @save="save"
    @reset="reset"
  >
    <div class="flex flex-wrap items-center gap-4">
      <PersonAvatar :person="person" size="lg" />
      <div class="flex flex-col items-start gap-1.5">
        <FileInput
          :accept="['image/jpeg', 'image/png', 'image/webp']"
          :max-size="5_000_000"
          :value="[]"
          :data-agent-confirm="`Replaces the profile photo for ${person.name}`"
          @reject="photoError = t('Choose a JPEG, PNG or WebP under 5 MB.')"
          @value-change="changePhoto"
        >
          <FileInputTrigger :data-agent-confirm="`Replaces the profile photo for ${person.name}`">
            <Upload v-bind="icon" />
            {{ t("Change photo") }}
          </FileInputTrigger>
        </FileInput>
        <span v-if="photoError" class="text-xs text-destructive" role="alert">{{ photoError }}</span>
      </div>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <LabelledField :label="t('Name')" :error="errors.name">
        <Input dir="auto" autocomplete="name" :value="draft.name" :maxlength="100" @input="update('name', value($event))" />
      </LabelledField>
      <LabelledField :label="t('Email')" :error="errors.email">
        <Input dir="ltr" type="email" autocomplete="email" :value="draft.email" :maxlength="254" @input="update('email', value($event))" />
      </LabelledField>
      <LabelledField :label="t('Job title')">
        <Input dir="auto" autocomplete="organization-title" :value="draft.title" :maxlength="100" @input="update('title', value($event))" />
      </LabelledField>
      <LabelledField :label="t('Phone')">
        <Input dir="ltr" type="tel" autocomplete="tel" :value="draft.phone" :maxlength="40" @input="update('phone', value($event))" />
      </LabelledField>
      <LabelledField :label="t('Time zone')">
        <Choice :label="t('Time zone')" :value="draft.timezone" :options="timezones" @change="update('timezone', $event)" />
      </LabelledField>
      <LabelledField :label="t('Bio')" class="sm:col-span-2">
        <Textarea dir="auto" :value="draft.bio" :maxlength="300" :rows="3" class="resize-y" @input="update('bio', value($event))" />
      </LabelledField>
    </div>
  </FormCard>
</template>
