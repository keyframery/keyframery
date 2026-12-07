<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"

import type { Role } from "../data"
import { LabelledField } from "../kit"
import { usePeopleLabel, usePeopleT } from "../people-strings"
import { useRouter } from "../router"
import { stripIsolates } from "../store-messages"
import { useStore } from "../store"

const props = defineProps<{ source?: Role }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const label = usePeopleLabel()
const name = ref(props.source ? stripIsolates(t("{name} copy", { name: label(props.source.name) })) : "")
const description = ref("")
const error = ref("")
const failure = ref("")
const title = computed(() => t(props.source ? "Duplicate role" : "Create role"))

function rename(value: string) {
  name.value = value
  error.value = ""
  failure.value = ""
}
function submit() {
  const trimmed = name.value.trim()
  if (!trimmed) { error.value = t("Enter a role name."); return }
  if (state.roles.some((role) => role.name.toLowerCase() === trimmed.toLowerCase())) {
    error.value = t("Choose a name that isn’t already in use.")
    return
  }
  try {
    const role = props.source ? actions.duplicateRole(props.source.id, trimmed)
      : actions.createRole({ name: trimmed, description: description.value.trim(), permissions: [] })
    emit("close")
    router.navigate(`/team/roles/${encodeURIComponent(role.id)}`)
  } catch (cause) {
    failure.value = cause instanceof Error ? cause.message : t("The role could not be saved.")
  }
}
</script>

<template>
  <Dialog :open="true" @open-change="(open: boolean) => { if (!open) emit('close') }">
    <DialogBackdrop />
    <DialogContent>
      <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ title }}</DialogTitle>
          <DialogDescription>{{ source ? t("Copy the permissions from {name} into a new role.", { name: label(source.name) }) : t("Name the role, then choose its permissions.") }}</DialogDescription>
        </DialogHeader>
        <LabelledField :label="t('Role name')" :error="error">
          <Input :value="name" :maxlength="60" @input="rename(($event.target as HTMLInputElement).value)" />
        </LabelledField>
        <LabelledField v-if="!source" :label="t('Description')">
          <Textarea :value="description" :maxlength="200" :rows="3" @input="description = ($event.target as HTMLTextAreaElement).value" />
        </LabelledField>
        <p v-if="failure" role="alert" class="text-[13px] text-destructive">{{ failure }}</p>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button variant="primary" type="submit" :data-agent-confirm="source ? `Copies the permissions from ${source.name} into a new role` : 'Creates a new role with no access'">{{ title }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
