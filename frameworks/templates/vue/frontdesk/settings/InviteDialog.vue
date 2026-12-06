<script setup lang="ts">
import { computed, reactive, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { isEmail } from "../auth-service"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { useStore } from "../store"
import { availableSeats, roleOptions } from "./team"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const options = computed(() => roleOptions(state))
const draft = reactive({ name: "", email: "", role: options.value.find(({ value }) => value === "member")?.value ?? options.value[0]?.value ?? "" })
const error = ref("")
const actionError = ref("")
const role = computed(() => options.value.find(({ value }) => value === draft.role))
function submit() {
  const email = draft.email.trim().toLowerCase()
  if (!isEmail(email)) {
    error.value = t("Enter a valid email address.")
    return
  }
  if (state.team.some((member) => member.email.toLowerCase() === email)) {
    error.value = t("A teammate already uses that address.")
    return
  }
  if (!role.value || !availableSeats(state)) return
  try {
    actions.inviteMember(email, role.value.value, draft.name.trim() || undefined)
    emit("close")
  } catch {
    actionError.value = t("The invitation could not be created. Review the details and try again.")
  }
}
const text = (event: Event) => (event.target as HTMLInputElement).value
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Invite to the team") }}</DialogTitle>
          <DialogDescription>{{ t("Choose a role for your new teammate.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Name')" :hint="t('Optional')">
          <Input autocomplete="name" :maxlength="100" :value="draft.name" @input="draft.name = text($event)" />
        </LabelledField>
        <LabelledField :label="t('Email')" :error="error">
          <Input autocomplete="email" type="email" dir="ltr" :maxlength="254" :value="draft.email" @input="draft.email = text($event); error = ''" />
        </LabelledField>
        <LabelledField :label="t('Role')">
          <Choice :label="t('Role')" :value="draft.role" :options="options" @change="draft.role = $event" />
        </LabelledField>
        <p v-if="actionError" role="alert" class="text-xs text-destructive">{{ actionError }}</p>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :disabled="!role || !availableSeats(state)" :data-agent-confirm="`Invites ${draft.email.trim()} as ${role?.label}`">{{ t("Send invitation") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
