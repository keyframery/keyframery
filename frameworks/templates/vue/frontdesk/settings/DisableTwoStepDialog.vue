<script setup lang="ts">
import { withSource } from "@ui-sdk/vue/observe"
import { onBeforeUnmount, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "@/components/keyframery/password-input"

import { currentAgentSource } from "../agent"
import { confirmIdentity } from "../auth-service"
import type { Member } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ person: Member }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const credential = ref("")
const error = ref("")
const pending = ref(false)
let closed = false
onBeforeUnmount(() => { closed = true })

async function submit() {
  if (pending.value || !credential.value) return
  const source = currentAgentSource()
  pending.value = true
  const valid = await confirmIdentity(state, props.person.email, credential.value)
  if (closed) return
  pending.value = false
  if (!valid) {
    error.value = t("Please enter your current password or a valid code.")
    return
  }
  withSource(source, () => actions.setTwoStep(false))
  emit("close")
}
const label = t("Password or authenticator code")
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Turn off two-step sign-in?") }}</DialogTitle>
          <DialogDescription>{{ t("Enter your current password or a valid code to turn off two-step sign-in.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="label" :error="error">
          <PasswordInput dir="ltr" autocomplete="current-password" :value="credential" @value-change="(value: string) => { credential = value; error = '' }">
            <PasswordInputControl :aria-label="label" />
            <PasswordInputToggle :aria-label="t('Show or hide password')" />
          </PasswordInput>
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="destructive" :disabled="pending || !credential" :data-agent-confirm="`Disables two-step sign-in for ${person.name}`">
            {{ t("Turn off") }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
