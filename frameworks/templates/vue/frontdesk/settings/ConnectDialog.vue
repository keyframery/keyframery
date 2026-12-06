<script setup lang="ts">
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

import { isEmail } from "../auth-service"
import type { Integration } from "../data"
import { useT } from "../i18n"
import { LabelledField } from "../kit"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ integration: Integration }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const email = ref(me(state)?.email ?? "")
const error = ref("")
function submit() {
  if (!isEmail(email.value)) {
    error.value = t("Enter a valid email address.")
    return
  }
  actions.setIntegration(props.integration.id, true, email.value.trim().toLowerCase())
  emit("close")
}
const set = (event: Event) => {
  email.value = (event.target as HTMLInputElement).value
  error.value = ""
}
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent>
      <form novalidate class="flex flex-col gap-5" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Connect {name}").replace("{name}", integration.name) }}</DialogTitle>
          <DialogDescription>{{ t("Choose an email for this demo connection.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Account email')" :error="error">
          <Input type="email" dir="ltr" autocomplete="email" :value="email" @input="set" />
        </LabelledField>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :data-agent-confirm="`Connects ${integration.name} as ${email.trim()}`">{{ t("Connect") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
