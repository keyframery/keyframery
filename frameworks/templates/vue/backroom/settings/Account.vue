<script setup lang="ts">
import { computed, ref } from "vue"
import { LogOut, ShieldCheck, Upload } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { FileInput, FileInputTrigger } from "@/components/keyframery/file-input"
import { Input } from "@/components/keyframery/input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/keyframery/password-input"
import { Switch } from "@/components/keyframery/switch"
import { auth, checkPassword, passwordRules } from "../auth"
import { ago } from "../format"
import { LabelledField, PersonAvatar, icon } from "../kit"
import { useShellState } from "../shell-state"
import { me, useStore } from "../store"
import FormCard from "./FormCard.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const { setOpen } = useShellState()
const person = computed(() => me(state))
function personProfile() {
  const member = person.value
  return { name: member?.name ?? "", email: member?.email ?? "", title: member?.title ?? "" }
}

const profile = ref(personProfile())
const errors = ref<Record<string, string>>({})
const pw = ref({ current: "", next: "", confirm: "" })
const pwErrors = ref<Record<string, string>>({})
const dirty = computed(() => {
  const member = person.value
  const draft = profile.value
  return !!member && (draft.name !== member.name || draft.email !== member.email || draft.title !== member.title)
})

function saveProfile() {
  const member = person.value
  if (!member) return
  const draft = profile.value
  const next: Record<string, string> = {}
  if (!draft.name.trim()) next.name = "Enter your name."
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(draft.email)) next.email = "Enter an email address like you@example.com."
  else if (state.team.some((m) => m.email === draft.email.toLowerCase() && m.id !== member.id)) next.email = "Someone on the team already uses this email."
  errors.value = next
  if (!Object.keys(next).length) actions.updateMember(member.id, { name: draft.name.trim(), email: draft.email.trim().toLowerCase(), title: draft.title.trim() })
}

function resetProfile() {
  profile.value = personProfile()
}

function setPasswordField(key: keyof typeof pw.value, value: string) {
  pw.value = { ...pw.value, [key]: value }
  pwErrors.value = { ...pwErrors.value, [key]: "" }
}

function savePassword() {
  const member = person.value
  if (!member) return
  const draft = pw.value
  const next: Record<string, string> = {}
  if (!checkPassword(member.email, draft.current)) next.current = "That isn't your current password."
  const failed = passwordRules.find((rule) => !rule.test(draft.next))
  if (failed) next.next = "The new password needs " + failed.label.toLowerCase() + "."
  else if (draft.next === draft.current) next.next = "Choose a password you haven't used here."
  if (draft.confirm !== draft.next) next.confirm = "The two new passwords don't match."
  pwErrors.value = next
  if (Object.keys(next).length) return
  auth.setPassword(member.email, draft.next)
  pw.value = { current: "", next: "", confirm: "" }
  actions.setAccount({}, "Password changed")
}

function updatePhoto(files: File[]) {
  const member = person.value
  if (member && files[0]) actions.updateMember(member.id, { avatar: URL.createObjectURL(files[0]) }, "Photo updated")
}
</script>

<template>
  <template v-if="person">
    <FormCard
      title="Profile"
      description="How the team sees you, on orders and in notes."
      :dirty="dirty"
      @save="saveProfile"
      resettable @reset="resetProfile"
    >
      <div class="flex items-center gap-4">
        <PersonAvatar :person="person" size="lg" />
        <FileInput
          accept="image/jpeg,image/png,image/webp"
          :max-size="5_000_000"
          :value="[]"
          @value-change="updatePhoto"
        >
          <FileInputTrigger>
            <Upload v-bind="icon" />
            Change photo
          </FileInputTrigger>
        </FileInput>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <LabelledField label="Name" :error="errors.name">
          <Input v-model="profile.name" autocomplete="name" />
        </LabelledField>
        <LabelledField label="Email" :error="errors.email">
          <Input type="email" v-model="profile.email" autocomplete="email" />
        </LabelledField>
        <LabelledField label="Job title" class="sm:col-span-2">
          <Input v-model="profile.title" />
        </LabelledField>
      </div>
    </FormCard>
    <FormCard
      title="Password"
      description="At least 8 characters, with a number and a symbol."
      :dirty="!!(pw.current || pw.next || pw.confirm)"
      @save="savePassword"
      save-label="Change password"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
          <LabelledField label="Current password" :error="pwErrors.current">
            <PasswordInput autocomplete="current-password" :value="pw.current" @value-change="(value) => setPasswordField('current', value)">
              <PasswordInputControl aria-label="Current password" />
              <PasswordInputToggle aria-label="Show current password" />
            </PasswordInput>
          </LabelledField>
        </div>
        <LabelledField label="New password" :error="pwErrors.next">
          <PasswordInput autocomplete="new-password" :value="pw.next" @value-change="(value) => setPasswordField('next', value)">
            <PasswordInputControl aria-label="New password" />
            <PasswordInputToggle aria-label="Show new password" />
          </PasswordInput>
        </LabelledField>
        <LabelledField label="Repeat the new password" :error="pwErrors.confirm">
          <PasswordInput autocomplete="new-password" :value="pw.confirm" @value-change="(value) => setPasswordField('confirm', value)">
            <PasswordInputControl aria-label="Repeat the new password" />
            <PasswordInputToggle aria-label="Show repeat the new password" />
          </PasswordInput>
        </LabelledField>
      </div>
    </FormCard>
    <Card>
      <CardHeader>
        <CardTitle>Security</CardTitle>
      </CardHeader>
      <CardContent class="flex flex-col gap-5">
        <label class="flex items-center justify-between gap-4 text-[13px]">
          <span class="flex items-start gap-3">
            <ShieldCheck v-bind="icon" class="mt-0.5 shrink-0 text-muted-foreground" />
            <span class="flex flex-col gap-0.5">
              <span class="font-medium">Two-step sign-in</span>
              <span class="text-[12px] text-muted-foreground">Ask for a six-digit code from your authenticator app after the password.</span>
            </span>
          </span>
          <Switch :checked="state.account.twoStep" @checked-change="(next) => actions.setAccount({ twoStep: next === true }, next ? 'Two-step sign-in is on' : 'Two-step sign-in is off')" />
        </label>
        <div class="flex items-center justify-between gap-4 text-[13px]">
          <span class="flex items-start gap-3">
            <LogOut v-bind="icon" class="mt-0.5 shrink-0 text-muted-foreground" />
            <span class="flex flex-col gap-0.5">
              <span class="font-medium">Sign out</span>
              <span class="text-[12px] text-muted-foreground">Signed in on this browser {{ ago(person.lastActive) }}.</span>
            </span>
          </span>
          <Button @click="setOpen('signOut', true)">Sign out</Button>
        </div>
      </CardContent>
    </Card>
  </template>
</template>
